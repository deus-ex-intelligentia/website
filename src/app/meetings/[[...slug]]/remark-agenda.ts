import type { Blockquote, Root } from 'mdast';
import { visit } from 'unist-util-visit';

export function getAgendaMarker(quote: Blockquote) {
  const first = quote.children[0];
  if (first?.type !== 'paragraph') return;
  const marker = first.children[0];
  if (marker?.type !== 'text') return;
  const match = /^\[!AGENDA\][ \t]*(?:\r?\n|$)/.exec(marker.value);
  if (!match || (match[0] === marker.value && !match[0].endsWith('\n') && first.children.length > 1)) return;
  return { first, marker, length: match[0].length };
}

export function remarkAgenda() {
  return (tree: Root) => {
    visit(tree, 'blockquote', (quote) => {
      const agenda = getAgendaMarker(quote);
      if (!agenda) return;
      const { first, marker, length } = agenda;

      marker.value = marker.value.slice(length);
      if (!marker.value) first.children.shift();
      if (!first.children.length) quote.children.shift();
      quote.data = {
        ...quote.data,
        hName: 'aside',
        hProperties: { ...quote.data?.hProperties, className: ['meeting-agenda'] },
      };
      quote.children.unshift({
        type: 'paragraph',
        data: { hProperties: { className: ['meeting-agenda-title'] } },
        children: [{ type: 'text', value: 'Agenda' }],
      });
    });
  };
}
