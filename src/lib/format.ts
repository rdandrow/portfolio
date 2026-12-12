import type { ProjectStatus } from './project-schema';

// Frontmatter dates are calendar dates parsed as UTC midnight, so format them in UTC;
// using the local timezone would render the previous day on builds west of UTC.
const dateFormatter = new Intl.DateTimeFormat('en-US', {
	year: 'numeric',
	month: 'long',
	day: 'numeric',
	timeZone: 'UTC',
});

export function formatDate(date: Date): string {
	return dateFormatter.format(date);
}

export function toIsoDate(date: Date): string {
	return date.toISOString().slice(0, 10);
}

/** The monogram in the header, e.g. "Ada Lovelace" → "AL". */
export function initials(name: string): string {
	return name
		.trim()
		.split(/\s+/)
		.map((word) => word[0].toUpperCase())
		.join('');
}

const statusLabels: Record<ProjectStatus, string> = {
	shipped: 'Shipped',
	'in-progress': 'In progress',
	concept: 'Concept',
};

/** A case study's status as a reader should see it: "in-progress" → "In progress". */
export function statusLabel(status: ProjectStatus): string {
	return statusLabels[status];
}
