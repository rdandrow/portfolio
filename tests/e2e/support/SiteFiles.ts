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

	/**
	 * Checks an external URL (scheduled, non-blocking run only). Returns `ok`, `blocked`
	 * for sites that refuse automated requests (401/403/429/999: LinkedIn, for one), or
	 * `broken` with the status or network error.
	 */
	async checkExternal(url: string): Promise<{ verdict: 'ok' | 'blocked' | 'broken'; detail: string }> {
		try {
			const response = await this.request.get(url, { timeout: 15_000, maxRedirects: 5 });
			const status = response.status();
			if (status < 400) return { verdict: 'ok', detail: String(status) };
			if ([401, 403, 429, 999].includes(status)) return { verdict: 'blocked', detail: String(status) };
			return { verdict: 'broken', detail: String(status) };
		} catch (error) {
			return { verdict: 'broken', detail: error instanceof Error ? error.message.split('\n')[0] : String(error) };
		}
	}

	/**
	 * Checks many external URLs, `concurrency` at a time, so a few slow hosts can't push
	 * the run past its timeout before anything is reported. Results keep input order.
	 */
	async checkExternalAll(
		urls: string[],
		concurrency = 6,
	): Promise<{ url: string; verdict: 'ok' | 'blocked' | 'broken'; detail: string }[]> {
		const results: { url: string; verdict: 'ok' | 'blocked' | 'broken'; detail: string }[] = new Array(urls.length);
		let next = 0;
		const worker = async () => {
			while (next < urls.length) {
				const index = next++;
				results[index] = { url: urls[index], ...(await this.checkExternal(urls[index])) };
			}
		};
		await Promise.all(Array.from({ length: Math.min(concurrency, urls.length) }, worker));
		return results;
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
