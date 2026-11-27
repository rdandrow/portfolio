import type { APIRoute } from 'astro';

import { buildRobotsTxt } from '../lib/seo';

// Generated rather than a static file in public/ so the Sitemap line always uses the
// configured `site` URL.
export const GET: APIRoute = ({ site }) => {
	if (!site) throw new Error('robots.txt: `site` must be set in astro.config.mjs');
	return new Response(buildRobotsTxt(site), {
		headers: { 'Content-Type': 'text/plain; charset=utf-8' },
	});
};
