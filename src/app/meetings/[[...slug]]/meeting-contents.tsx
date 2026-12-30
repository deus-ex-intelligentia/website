import { fromMarkdown } from 'mdast-util-from-markdown';
import type { Nodes, Root } from 'mdast';
import { visit } from 'unist-util-visit';
import { getAgendaMarker } from './remark-agenda';

type Entry = { id: string; label: string; children: Entry[] };

function headingText(node: Nodes): string {
  if (node.type === 'image' || node.type === 'imageReference') return node.alt ?? '';
  if (node.type === 'text' || node.type === 'inlineCode') return node.value;
  if ('children' in node) return node.children.map(headingText).join('');
  return '';
}

export function getMeetingContents(markdown: string) {
  const entries: Entry[] = [];
  const anchors = new Map<number, string>();
  const used = new Set<string>();
  let parent: Entry | undefined;

  visit(fromMarkdown(markdown), (node) => {
    const depth = node.type === 'heading' ? node.depth : undefined;
    const agenda = node.type === 'blockquote' && getAgendaMarker(node);
    if (depth !== undefined && depth <= 2) parent = undefined;
    if (depth !== 2 && depth !== 3 && !agenda) return;
    const offset = node.position?.start.offset;
    if (offset === undefined) return;

    const label = agenda ? 'Agenda' : headingText(node).trim() || 'Section';
    const slug = label.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, '-').replace(/^-+|-+$/g, '');
    const base = `meeting-${slug || 'section'}`;
    let id = base;
    for (let suffix = 2; used.has(id); suffix++) id = `${base}-${suffix}`;
    used.add(id);
    anchors.set(offset, id);

    const entry = { id, label, children: [] };
    if (depth === 2) parent = entry;
    if ((depth === 3 || agenda) && parent) parent.children.push(entry);
    else entries.push(entry);
  });

  function remarkMeetingAnchors() {
    return (tree: Root) => {
      visit(tree, (node) => {
        if (node.type !== 'heading' && node.type !== 'blockquote') return;
        const offset = node.position?.start.offset;
        const id = offset === undefined ? undefined : anchors.get(offset);
        if (id) node.data = { ...node.data, hProperties: { ...node.data?.hProperties, id } };
      });
    };
  }

  return { entries, remarkMeetingAnchors };
}

function ContentsList({ entries }: { entries: Entry[] }) {
  return (
    <ul role="list">
      {entries.map(({ id, label, children }) => (
        <li key={id}>
          <a href={`#${encodeURIComponent(id)}`}>{label}</a>
          {children.length > 0 && <ContentsList entries={children} />}
        </li>
      ))}
    </ul>
  );
}

export function MeetingContents({ entries }: { entries: Entry[] }) {
  if (!entries.length) return null;
  return (
    <nav className="meeting-contents" aria-labelledby="toc-title">
      <h2 id="toc-title">Table of contents</h2>
      <ContentsList entries={entries} />
    </nav>
  );
}
