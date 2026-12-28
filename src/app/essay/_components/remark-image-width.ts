import type { Parent, Root } from 'mdast';

const widthPattern = /^\{width=([1-9]\d*)\}/;

function applyImageWidths(parent: Parent, source: string) {
  for (const [index, node] of parent.children.entries()) {
    if ('children' in node) applyImageWidths(node, source);
    if (node.type !== 'image' && node.type !== 'imageReference') continue;

    const next = parent.children[index + 1];
    if (next?.type !== 'text') continue;

    const offset = node.position?.end.offset;
    const match = widthPattern.exec(next.value);
    if (!match || offset === undefined || !source.startsWith(match[0], offset)) continue;

    const width = Number(match[1]);
    if (!Number.isSafeInteger(width)) continue;

    node.data = { ...node.data, hProperties: { ...node.data?.hProperties, width } };
    next.value = next.value.slice(match[0].length);
  }
}

export function remarkImageWidth() {
  return (tree: Root, file: { toString(): string }) => applyImageWidths(tree, file.toString());
}
