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
	// Code blocks in case studies: a light and a dark theme, switched with the rest of the
	// site in src/styles/global.css (defaultColor: false emits only CSS variables). The
	// "default" GitHub palettes keep comment text above WCAG AA contrast in both modes.
	markdown: {
		shikiConfig: {
			themes: { light: 'github-light-default', dark: 'github-dark-default' },
			defaultColor: false,
		},
	},
	vite: {
		plugins: [tailwindcss()],
	},
});
