import type { ProjectFrontmatter } from './project-schema';

/**
 * The id of the projects page's section on how every project is built. Case studies link to it
 * from Markdown, which can't import this: an e2e test checks their links against it.
 */
export const howBuiltSectionId = 'how-these-projects-are-built';

/**
 * The workflow panel at the top of the projects page: the steps of the account in the section
 * below the cards, in its order, shortened. The owner chose each wording (2026-12-14); change them with
 * the owner, and keep them in step with that account.
 */
export const workflowSteps = [
	'A detailed implementation plan comes first',
	'A second AI model audits the plan; I approve it',
	'TDD: a failing test first, then the code',
	'Code review and hands-on checks',
	'Mutation check: break the code, and the test must fail',
	'A second AI model audits the change',
	'PR is opened; required CI gates must pass',
	'I review the code before merging',
] as const;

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
