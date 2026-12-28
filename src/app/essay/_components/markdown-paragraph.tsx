import { Children, cloneElement, isValidElement, type ComponentProps, type ReactElement } from 'react';
import type { ExtraProps } from 'react-markdown';

export function MarkdownParagraph({ children, node: _node, ...props }: ComponentProps<'p'> & ExtraProps) {
  const items = Children.toArray(children).filter((child) => {
    if (typeof child === 'string') return child.trim() !== '';
    return !(isValidElement(child) && child.type === 'br');
  });

  if (
    !items.length ||
    !items.every((item): item is ReactElement<ComponentProps<'img'>> => isValidElement(item) && item.type === 'img') ||
    (items.length === 1 && !items[0].props.title)
  ) {
    return <p {...props}>{children}</p>;
  }

  return (
    <div className="article-images">
      {items.map((image) => (
        <figure key={image.key}>
          {cloneElement(image, { title: undefined })}
          {image.props.title && <figcaption>{image.props.title}</figcaption>}
        </figure>
      ))}
    </div>
  );
}
