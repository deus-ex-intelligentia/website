import type { Root, Text } from 'mdast';
import { visit } from 'unist-util-visit';

export function remarkTextColor() {
  return (tree: Root) => {
    visit(tree, 'text', (node, index, parent) => {
      if (!parent || index === undefined) return;

      const parts: Text[] = [];
      let cursor = 0;
      for (const match of node.value.matchAll(/\[([^\[\]\r\n]+)\]\{color=(red|blue|green|#(?:[\da-fA-F]{6}|[\da-fA-F]{3}))\}/g)) {
        const start = match.index;
        const color = match[2];
        if (start > cursor) parts.push({ type: 'text', value: node.value.slice(cursor, start) });
        parts.push({
          type: 'text',
          value: match[1],
          data: {
            hName: 'span',
            hProperties: color.startsWith('#') ? { style: `color: ${color}` } : { className: [`essay-text-${color}`] },
          },
        });
        cursor = start + match[0].length;
      }
      if (!parts.length) return;
      if (cursor < node.value.length) parts.push({ type: 'text', value: node.value.slice(cursor) });

      parent.children.splice(index, 1, ...parts);
      return index + parts.length;
    });
  };
}
