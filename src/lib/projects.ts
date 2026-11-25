import type { ProjectFrontmatter } from './project-schema';

// Minimal shape the helpers need, satisfied by both `CollectionEntry<'projects'>` and
// plain test fixtures.
export interface ProjectEntry {
	id: string;
	data: ProjectFrontmatter;
}

export function sortByDate<T extends ProjectEntry>(entries: T[]): T[] {
	return [...entries].sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export function filterByTag<T extends ProjectEntry>(entries: T[], tag: string): T[] {
	return entries.filter((entry) => entry.data.tags.includes(tag));
}

export function filterByStatus<T extends ProjectEntry>(
	entries: T[],
	status: ProjectFrontmatter['status'],
): T[] {
	return entries.filter((entry) => entry.data.status === status);
}

export function filterFeatured<T extends ProjectEntry>(entries: T[]): T[] {
	return entries.filter((entry) => entry.data.featured);
}
