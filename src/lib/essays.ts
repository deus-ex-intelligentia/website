import 'server-only';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { cache } from 'react';
import { parse } from 'yaml';
import { readSocialImage } from './social-image';
import { getAuthorById, type AuthorProfile } from './authors';

const frontMatterPattern = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)^---[ \t]*(?:\r?\n|$)/m;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const draftsDirectory = join(process.cwd(), 'content', 'drafts_essay');

type Essay = {
  slug: string;
  title: string;
  excerpt: string;
  topic: string;
  date: string;
  isDraft: boolean;
  authors: (Pick<AuthorProfile, 'name' | 'picture'> & { id?: string })[];
  markdown: string;
  ogImage?: string;
};

export type EssaySummary = Omit<Essay, 'authors' | 'markdown' | 'ogImage'> & { authorNames: string[] };

function readEssay(directory: string, filename: string): Essay {
  const slug = filename.slice(0, -3);
  if (!slugPattern.test(slug)) {
    throw new Error(`${filename}: use a lowercase, hyphen-separated filename.`);
  }

  const file = readFileSync(join(directory, filename), 'utf8');
  const frontMatter = frontMatterPattern.exec(file);
  if (!frontMatter || frontMatter.index !== 0) {
    throw new Error(`${filename}: expected YAML front matter at the start of the file.`);
  }

  const metadata = parse(frontMatter[1]);
  function requiredText(key: string) {
    const value = metadata?.[key];
    if (typeof value !== 'string' || !value.trim()) {
      throw new Error(`${filename}: ${key} must be nonempty text.`);
    }
    return value.trim();
  }

  const date = requiredText('date');
  const parsedDate = new Date(date);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== date
  ) {
    throw new Error(`${filename}: date must be a calendar date in YYYY-MM-DD format.`);
  }

  const authors = metadata?.authors ?? [];
  if (!Array.isArray(authors) || !authors.every((author) => typeof author === 'string' && author.trim())) {
    throw new Error(`${filename}: authors must be a list of profile IDs or names.`);
  }

  return {
    slug,
    title: requiredText('title'),
    excerpt: requiredText('excerpt'),
    topic: requiredText('topic'),
    date,
    isDraft: directory === draftsDirectory,
    ogImage: readSocialImage(metadata?.ogImage),
    authors: authors.map((author: string) => {
      const nameOrId = author.trim();
      return getAuthorById(nameOrId) ?? { name: nameOrId };
    }),
    markdown: file.slice(frontMatter[0].length).trim(),
  };
}

const getEssays = cache(() => {
  const directory = process.env.DEI_R2_ESSAYS_DIRECTORY;
  if (!directory) {
    throw new Error('Run npm run dev or npm run build to load essays from R2.');
  }

  const files = new Map<string, string>();
  const directories = process.env.NODE_ENV === 'development' && existsSync(draftsDirectory)
    ? [directory, draftsDirectory]
    : [directory];
  for (const source of directories) {
    for (const entry of readdirSync(source, { withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith('.md')) files.set(entry.name, source);
    }
  }

  return Array.from(files, ([filename, source]) => readEssay(source, filename))
    .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
});

function toSummary({ slug, title, excerpt, topic, date, isDraft, authors }: Essay): EssaySummary {
  return { slug, title, excerpt, topic, date, isDraft, authorNames: authors.map(({ name }) => name) };
}

export function getEssaySummaries(): EssaySummary[] {
  return getEssays().map(toSummary);
}

export function getEssayBySlug(slug: string) {
  return getEssays().find((essay) => essay.slug === slug);
}

export function getEssaysByAuthor(authorId: string): EssaySummary[] {
  return getEssays()
    .filter((essay) => essay.authors.some((author) => author.id === authorId))
    .map(toSummary);
}
