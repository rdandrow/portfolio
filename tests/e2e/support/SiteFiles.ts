import type { APIRequestContext, APIResponse } from '@playwright/test';

/** Non-HTML build output (sitemap, robots.txt, images), fetched over HTTP. */
export class SiteFiles {
	readonly request: APIRequestContext;

	constructor(request: APIRequestContext) {
		this.request = request;
	}

	async get(path: string): Promise<APIResponse> {
		return this.request.get(path);
	}

	/** Every `<loc>` in the sitemap, following the sitemap index to its child sitemaps. */
	async sitemapUrls(): Promise<string[]> {
		const index = await this.request.get('/sitemap-index.xml');
		if (!index.ok()) throw new Error(`/sitemap-index.xml returned ${index.status()}`);
		const urls: string[] = [];
		for (const sitemapUrl of locs(await index.text())) {
			const path = new URL(sitemapUrl).pathname;
			const sitemap = await this.request.get(path);
			if (!sitemap.ok()) throw new Error(`${path} (listed in the sitemap index) returned ${sitemap.status()}`);
			urls.push(...locs(await sitemap.text()));
		}
		return urls;
	}
}

function locs(xml: string): string[] {
	return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
}
