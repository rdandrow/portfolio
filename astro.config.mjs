// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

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
	// Self-hosted (section 5.3: no external font requests), from the pinned @fontsource
	// packages so a build never fetches a font. Latin subset only; Astro adds a
	// size-matched fallback, so text doesn't shift when the font arrives.
	fonts: [
		{
			provider: fontProviders.local(),
			name: 'Martian Mono',
			cssVariable: '--font-martian-mono',
			fallbacks: ['ui-monospace', 'monospace'],
			options: {
				variants: [
					{
						src: ['@fontsource-variable/martian-mono/files/martian-mono-latin-wght-normal.woff2'],
						weight: '100 800',
						style: 'normal',
					},
				],
			},
		},
		{
			provider: fontProviders.local(),
			name: 'Hanken Grotesk',
			cssVariable: '--font-hanken-grotesk',
			fallbacks: ['system-ui', 'sans-serif'],
			options: {
				variants: [
					{
						src: ['@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2'],
						weight: '100 900',
						style: 'normal',
					},
				],
			},
		},
	],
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
