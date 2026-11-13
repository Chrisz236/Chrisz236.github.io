import { getCollection, type CollectionEntry } from 'astro:content';
import type { Locale } from './i18n/ui';

export type Project = CollectionEntry<'projects'>;

export const slugOf = (p: Project) => p.id.split('/').slice(1).join('/');

export async function getProjects(lang: Locale): Promise<Project[]> {
  const all = await getCollection('projects', (p) => p.id.startsWith(`${lang}/`));
  return all.sort((a, b) => a.data.order - b.data.order);
}
