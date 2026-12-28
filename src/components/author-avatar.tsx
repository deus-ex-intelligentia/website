import { statSync } from 'node:fs';
import { join, sep } from 'node:path';
import Image from 'next/image';

const publicDirectory = join(process.cwd(), 'public');

function availablePicture(picture?: string) {
  const src = picture?.trim();
  if (!src?.startsWith('/') || src.startsWith('//')) return src;

  try {
    const pathname = new URL(src, 'http://localhost').pathname;
    for (const directory of [process.env.DEI_R2_IMAGES_DIRECTORY, publicDirectory]) {
      if (!directory) continue;
      const file = join(directory, decodeURIComponent(pathname));
      if (file.startsWith(directory + sep) && statSync(file, { throwIfNoEntry: false })?.isFile()) {
        return src;
      }
    }
  } catch {
    return undefined;
  }
}

export function AuthorAvatar({ picture, size }: { picture?: string; size: number }) {
  const src = availablePicture(picture);
  if (src) {
    return <Image className="author-avatar" src={src} alt="" width={size} height={size} unoptimized />;
  }

  return (
    <span className="author-avatar author-avatar-placeholder" aria-hidden="true" style={{ width: size, height: size }}>
      ^_^
    </span>
  );
}
