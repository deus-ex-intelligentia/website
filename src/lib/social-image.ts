const defaultImage = '/assets/images/defualt_og.png';

export function readSocialImage(value: unknown): string | undefined {
  if (typeof value !== 'string') return;
  const path = value.trim();
  if (/^\/(?![/\\])/.test(path) || /^https:\/\//i.test(path)) return path;
}

export function socialImages(image?: string) {
  return image
    ? [{ url: image }]
    : [{ url: defaultImage, width: 1200, height: 630, alt: 'DEI' }];
}
