/**
 * Normalizes a pathname to the form the site is served at (`build.format: 'file'`,
 * `trailingSlash: 'never'`): no `.html`, no `/index`, no trailing slash except the root.
 * At build time Astro.url.pathname is e.g. `/about.html`; in dev it's `/about`.
 */
export function normalizePathname(pathname: string): string {
	const path = pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
	const trimmed = path.replace(/\/+$/, '');
	return trimmed === '' ? '/' : trimmed;
}

/** Whether `pathname` (from Astro.url) is the page `href` links to. */
export function isCurrentPage(pathname: string, href: string): boolean {
	return normalizePathname(pathname) === normalizePathname(href);
}
