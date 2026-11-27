import type { SitePage } from '../pages';
import { classifyLink, parseSrcset } from './links';
import type { SiteFiles } from './SiteFiles';

export interface CrawlResult {
	/** Pages reached by following links, by path. */
	pages: Set<string>;
	/** One line per broken internal link, fragment, or asset. */
	broken: string[];
	/** External URLs, each with the pages that link to it. */
	external: Map<string, Set<string>>;
}

/**
 * Crawls the site from `startPaths` by following links the way a visitor would, checking
 * every internal link, `#fragment`, and asset it finds. Pages are rendered in the browser
 * (so the DOM is what users get); everything else is fetched over HTTP.
 */
export async function crawlSite(
	sitePage: SitePage,
	siteFiles: SiteFiles,
	origin: string,
	startPaths: string[],
): Promise<CrawlResult> {
	const pages = new Set<string>();
	const checked = new Map<string, boolean>(); // path → reachable
	const broken: string[] = [];
	const external = new Map<string, Set<string>>();
	const fragments: { path: string; hash: string; from: string }[] = [];
	const queue = [...startPaths];

	const note = (target: string, from: string) => {
		const ref = classifyLink(target, new URL(from, origin).href, origin);
		if (ref.kind === 'external') {
			external.set(ref.url, (external.get(ref.url) ?? new Set()).add(from));
		} else if (ref.kind === 'internal') {
			if (ref.hash) fragments.push({ path: ref.path, hash: ref.hash, from });
			return ref.path;
		}
		return undefined;
	};

	const checkPath = async (path: string, from: string) => {
		if (checked.has(path)) {
			if (!checked.get(path)) broken.push(`${path} (unreachable) linked from ${from}`);
			return;
		}
		const response = await siteFiles.get(path);
		checked.set(path, response.ok());
		if (!response.ok()) {
			broken.push(`${path} (${response.status()}) linked from ${from}`);
		} else if ((response.headers()['content-type'] ?? '').includes('text/html')) {
			queue.push(path);
		}
	};

	while (queue.length > 0) {
		const path = queue.shift()!;
		if (pages.has(path)) continue;
		pages.add(path);
		checked.set(path, true);
		await sitePage.goto(path);

		for (const href of await sitePage.linkHrefs()) {
			const target = note(href, path);
			if (target !== undefined) await checkPath(target, path);
		}
		const assets = await sitePage.assetReferences();
		for (const url of [...assets.urls, ...assets.srcsets.flatMap(parseSrcset)]) {
			const target = note(url, path);
			if (target !== undefined) await checkPath(target, path);
		}
	}

	// Fragment targets: the page must contain an element with that id.
	const byPath = Map.groupBy(fragments, (fragment) => fragment.path);
	for (const [path, refs] of byPath) {
		if (!checked.get(path)) continue; // already reported as broken
		await sitePage.goto(path);
		for (const { hash, from } of refs) {
			if (!(await sitePage.hasElementWithId(hash))) broken.push(`${path}#${hash} (no such id) linked from ${from}`);
		}
	}

	return { pages, broken: [...new Set(broken)], external };
}
