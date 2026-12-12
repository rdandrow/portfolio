import type { ProjectFrontmatter } from './project-schema';

/**
 * The id of the projects page's section on how every project is built. Case studies link to it
 * from Markdown, which can't import this: an e2e test checks their links against it.
 */
export const howBuiltSectionId = 'how-these-projects-are-built';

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

export function filterByStatus<T extends ProjectEntry>(entries: T[], status: ProjectFrontmatter['status']): T[] {
	return entries.filter((entry) => entry.data.status === status);
}

/**
 * The order the projects index lists case studies in: those with an `order` first, lowest
 * first, then the rest newest first. A tie in `order` falls back to newest first.
 */
export function sortForListing<T extends ProjectEntry>(entries: T[]): T[] {
	const rank = (entry: T) => entry.data.order ?? Number.MAX_SAFE_INTEGER;
	// sortByDate returns a copy, and sort is stable, so equal ranks stay newest first.
	return sortByDate(entries).sort((a, b) => rank(a) - rank(b));
}
