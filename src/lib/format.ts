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
