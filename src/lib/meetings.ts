import 'server-only';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { cache } from 'react';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { defaultUrlTransform } from 'react-markdown';
import { EXIT, visit } from 'unist-util-visit';
import { getAuthorById, type AuthorProfile } from './authors';
import { parse } from 'yaml';
import { readSocialImage } from './social-image';

const draftsDirectory = join(process.cwd(), 'content', 'drafts_meeting');

type MeetingImage = { src: string; alt: string; caption?: string };
type Meeting = {
  slug: string;
  title: string;
  date: string;
  excerpt: string;
  body: string;
  ogImage?: string;
  isDraft: boolean;
  images: MeetingImage[];
  participants: Pick<AuthorProfile, 'id' | 'name' | 'picture'>[];
};
export type MeetingSummary = Pick<Meeting, 'slug' | 'title' | 'date' | 'excerpt' | 'isDraft'> & {
  thumbnail?: Pick<MeetingImage, 'src' | 'alt'>;
};

function readMeeting(directory: string, filename: string): Meeting {
  const extension = extname(filename);
  const slug = filename.slice(0, -extension.length);
  const location = `meetings/${filename}`;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error(`${location}: use a lowercase, hyphen-separated filename.`);
  }

  const source = readFileSync(join(directory, filename), 'utf8');
  const frontMatter = extension === '.md'
    ? /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)^---[ \t]*(?:\r?\n|$)/m.exec(source)
    : null;
  if (extension === '.md' && frontMatter?.index !== 0) {
    throw new Error(`${location}: expected YAML front matter at the start of the file.`);
  }
  let data: Record<string, unknown>;
  try {
    data = frontMatter ? parse(frontMatter[1]) : JSON.parse(source);
  } catch {
    throw new Error(`${location}: could not parse ${frontMatter ? 'YAML front matter' : 'JSON'}.`);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error(`${location}: expected an object containing meeting fields.`);
  }
  function text(key: string): string {
    const value = data?.[key];
    if (typeof value !== 'string' || !value.trim()) throw new Error(`${location}: ${key} must be nonempty text.`);
    return value.trim();
  }

  const date = text('date');
  const parsed = new Date(date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new Error(`${location}: date must be a calendar date in YYYY-MM-DD format.`);
  }
  const images = data.images === undefined ? [] : data.images;
  if (!Array.isArray(images) || !images.every((image) =>
    typeof image?.src === 'string' && /^\/assets\/images\/meetings\/(?:[\w.-]+\/)*[\w.-]+\.(?:apng|avif|bmp|gif|ico|jpe?g|png|webp)$/i.test(image.src) &&
    !image.src.split('/').some((part: string) => part === '.' || part === '..') &&
    typeof image.alt === 'string' && (image.caption === undefined || typeof image.caption === 'string')
  )) {
    throw new Error(`${location}: images must contain a meeting image path, alt text, and an optional caption.`);
  }

  const body = frontMatter ? source.slice(frontMatter[0].length).trim() : text('body');
  if (!body) throw new Error(`${location}: body must be nonempty text.`);

  const participantIds = data.participants === undefined ? [] : data.participants;
  if (!Array.isArray(participantIds) || !participantIds.every((id) => typeof id === 'string' && id.trim())) {
    throw new Error(`${location}: participants must be a list of author IDs.`);
  }
  const participants = [...new Set(participantIds.map((id: string) => id.trim()))].map((id) => {
    const author = getAuthorById(id);
    if (!author) throw new Error(`${location}: participant "${id}" is missing from metadata/authors.json.`);
    return { id: author.id, name: author.name, picture: author.picture };
  });

  return {
    slug, title: text('title'), date, excerpt: text('excerpt'), body, images, participants,
    ogImage: readSocialImage(data.ogImage),
    isDraft: directory === draftsDirectory,
  };
}

export const getMeetings = cache(() => {
  const directory = process.env.DEI_R2_MEETINGS_DIRECTORY;
  if (!directory) throw new Error('Run npm run dev or npm run build to load meetings from R2.');
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format();
  const filenames = new Set(readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(md|json)$/.test(entry.name))
    .map((entry) => entry.name));
  const sources = new Map<string, { directory: string; filename: string }>();
  for (const filename of filenames) {
    if (filename.endsWith('.json') && filenames.has(filename.replace(/\.json$/, '.md'))) continue;
    sources.set(filename.slice(0, -extname(filename).length), { directory, filename });
  }
  if (process.env.NODE_ENV === 'development' && existsSync(draftsDirectory)) {
    for (const entry of readdirSync(draftsDirectory, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
      sources.set(entry.name.slice(0, -3), { directory: draftsDirectory, filename: entry.name });
    }
  }
  return [...sources.values()].flatMap((source) => {
    const meeting = readMeeting(source.directory, source.filename);
    return meeting.isDraft || meeting.date <= today ? [meeting] : [];
  }).sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
});

export function getMeetingSummaries(): MeetingSummary[] {
  return getMeetings().map(({ slug, title, date, excerpt, body, images, isDraft }) => {
    const tree = fromMarkdown(body);
    const definitions = new Map<string, string>();
    visit(tree, 'definition', ({ identifier, url }) => {
      if (!definitions.has(identifier)) definitions.set(identifier, url);
    });

    let thumbnail: MeetingSummary['thumbnail'];
    visit(tree, (node) => {
      if (node.type !== 'image' && node.type !== 'imageReference') return;
      const url = node.type === 'image' ? node.url : definitions.get(node.identifier);
      const src = url && defaultUrlTransform(url);
      if (!src) return;
      thumbnail = { src, alt: node.alt ?? '' };
      return EXIT;
    });
    const firstImage = images[0];
    if (!thumbnail && firstImage) thumbnail = { src: firstImage.src, alt: firstImage.alt };
    return { slug, title, date, excerpt, thumbnail, isDraft };
  });
}
