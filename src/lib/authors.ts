import 'server-only';
import { readFileSync } from 'node:fs';

export type AuthorProfile = {
  id: string;
  name: string;
  description: string;
  picture?: string;
  bio?: string[];
};

function readProfiles(): Record<string, Omit<AuthorProfile, 'id'>> {
  const file = process.env.DEI_R2_AUTHORS_FILE;
  if (!file) {
    throw new Error('Run npm run dev or npm run build to load metadata/authors.json from R2.');
  }

  let profiles;
  try {
    profiles = JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    throw new Error('Could not read metadata/authors.json as JSON.');
  }
  if (!profiles || typeof profiles !== 'object' || Array.isArray(profiles)) {
    throw new Error('metadata/authors.json must contain an object keyed by author ID.');
  }
  return profiles;
}

export const authorProfiles: AuthorProfile[] = Object.entries(readProfiles()).map(([id, profile]) => {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
    throw new Error(`metadata/authors.json: use a lowercase, hyphen-separated ID for ${id}.`);
  }
  if (
    !profile || typeof profile.name !== 'string' || typeof profile.description !== 'string' ||
    (profile.picture !== undefined && typeof profile.picture !== 'string') ||
    (profile.bio !== undefined && (!Array.isArray(profile.bio) || !profile.bio.every((item) => typeof item === 'string')))
  ) {
    throw new Error(`metadata/authors.json: invalid profile fields for ${id}.`);
  }

  return { ...profile, id };
});

export function getAuthorById(id: string) {
  return authorProfiles.find((author) => author.id === id);
}
