// @ts-check
import { defineConfig } from 'astro/config';

import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

import { site } from './src/lib/site.ts';

// https://astro.build/config
export default defineConfig({
	site: site.url,
	// Emit `about.html` instead of `about/index.html` so Cloudflare Pages serves `/about`
	// directly rather than 308-redirecting to `/about/`. Internal links, canonical URLs,
	// and the sitemap all use the no-trailing-slash form, so they match what's served.
	build: { format: 'file' },
	trailingSlash: 'never',
	integrations: [sitemap()],
	vite: {
		plugins: [tailwindcss()],
	},
});
