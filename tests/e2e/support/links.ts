// Pure helpers for the link checker (tests/e2e/links.spec.ts). Unit-tested in
// tests/unit/links.test.ts.

export type LinkTarget =
	| { kind: 'internal'; path: string; hash: string }
	| { kind: 'external'; url: string }
	| { kind: 'skip'; reason: string };

/**
 * Decides how the crawler treats an href found on `pageUrl`: follow it (internal),
 * check it on the scheduled external run (external), or ignore it (skip).
 */
export function classifyLink(href: string, pageUrl: string, origin: string): LinkTarget {
	if (href.trim() === '') return { kind: 'skip', reason: 'empty href' };

	let url: URL;
	try {
		url = new URL(href, pageUrl);
	} catch {
		return { kind: 'skip', reason: `unparseable href: ${href}` };
	}

	if (url.protocol !== 'http:' && url.protocol !== 'https:') {
		return { kind: 'skip', reason: `${url.protocol} link` };
	}

	if (url.origin === origin) {
		return { kind: 'internal', path: url.pathname, hash: decodeFragment(url.hash.slice(1)) };
	}

	url.hash = '';
	return { kind: 'external', url: url.href };
}

/** Percent-decodes a fragment, keeping it as written if the encoding is malformed. */
function decodeFragment(fragment: string): string {
	try {
		return decodeURIComponent(fragment);
	} catch {
		return fragment;
	}
}

/** The candidate URLs in an `srcset` attribute, without their width/density descriptors. */
export function parseSrcset(srcset: string): string[] {
	return srcset
		.split(',')
		.map((candidate) => candidate.trim().split(/\s+/)[0])
		.filter((url): url is string => Boolean(url));
}
