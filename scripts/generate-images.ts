// Generates the favicon set and default Open Graph image from src/lib/site.ts, using the
// Chromium that Playwright already installs (no extra image dependencies).
//
//   npm run generate:images
//
// Rerun after changing the name, role, site URL, or accent color, and commit the output in public/.
import { readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';

import { chromium } from '@playwright/test';

import { initials } from '../src/lib/format.ts';
import { site } from '../src/lib/site.ts';

// Keep in sync with the light-mode tokens in src/styles/global.css.
const ACCENT = '#0b6b45';
const ON_ACCENT = '#fbfdfb';
const BAND = '#0f4632';
const ON_BAND = '#e9f4ed';
const BAND_HEADING = '#ffd56e';

// The "RD" monogram, drawn as strokes: a favicon can't load the site's font. The letters
// are fixed, so redraw them if the initials in src/lib/site.ts ever change.
const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
	<rect width="32" height="32" rx="5" fill="${ACCENT}"/>
	<g fill="none" stroke="${ON_ACCENT}" stroke-width="3.2" stroke-linejoin="round">
		<path d="M6.6 24V9.6h3.7a4 4 0 0 1 0 8H6.6M10.4 17.6L14.6 24"/>
		<path d="M19.1 9.6v12.8h1.6a5 5 0 0 0 5-5v-2.8a5 5 0 0 0-5-5z"/>
	</g>
</svg>
`;

const fontFile = (path: string) =>
	readFileSync(new URL(`../node_modules/@fontsource-variable/${path}`, import.meta.url)).toString('base64');

const escapeHtml = (text: string) =>
	text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const ogHtml = `<!doctype html>
<html><head><style>
@font-face { font-family: Display; font-weight: 100 800; src: url(data:font/woff2;base64,${fontFile('martian-mono/files/martian-mono-latin-wght-normal.woff2')}) }
</style></head><body style="margin:0">
<div style="box-sizing:border-box;width:1200px;height:630px;padding:80px;display:flex;flex-direction:column;justify-content:space-between;background:${BAND};color:${ON_BAND};font-family:Display,monospace">
	<div style="font-size:40px;font-weight:700;color:${BAND_HEADING}">[${escapeHtml(initials(site.name))}]</div>
	<div>
		<div style="font-size:104px;font-weight:700;line-height:1;letter-spacing:-0.07em">${escapeHtml(site.name)}</div>
		<div style="margin-top:32px;font-size:40px;letter-spacing:-0.03em;color:${BAND_HEADING}">${escapeHtml(site.role)}</div>
	</div>
	<div style="font-size:26px;letter-spacing:-0.03em">${escapeHtml(new URL(site.url).host)}</div>
</div>
</body></html>`;

/** Wraps a PNG in a single-image .ico container (PNG-in-ICO, supported by all modern browsers). */
function pngToIco(png: Buffer, size: number): Buffer {
	const header = Buffer.alloc(6 + 16);
	header.writeUInt16LE(0, 0); // reserved
	header.writeUInt16LE(1, 2); // type: icon
	header.writeUInt16LE(1, 4); // image count
	header.writeUInt8(size, 6); // width
	header.writeUInt8(size, 7); // height
	header.writeUInt8(0, 8); // palette colors
	header.writeUInt8(0, 9); // reserved
	header.writeUInt16LE(1, 10); // color planes
	header.writeUInt16LE(32, 12); // bits per pixel
	header.writeUInt32LE(png.length, 14); // image size
	header.writeUInt32LE(header.length, 18); // image offset
	return Buffer.concat([header, png]);
}

const browser = await chromium.launch();
try {
	const page = await browser.newPage();

	async function renderSvg(size: number, background?: string): Promise<Buffer> {
		await page.setViewportSize({ width: size, height: size });
		await page.setContent(
			`<body style="margin:0;line-height:0;background:${background ?? 'transparent'}">${faviconSvg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body>`,
		);
		return page.screenshot({ omitBackground: !background });
	}

	await writeFile('public/favicon.svg', faviconSvg);
	await writeFile('public/favicon.ico', pngToIco(await renderSvg(32), 32));
	// iOS applies its own rounded mask and fills transparency with black, so render the
	// touch icon on an opaque accent background.
	await writeFile('public/apple-touch-icon.png', await renderSvg(180, ACCENT));

	await page.setViewportSize({ width: 1200, height: 630 });
	await page.setContent(ogHtml);
	await page.evaluate(() => document.fonts.ready.then(() => undefined));
	await writeFile('public/og-default.png', await page.screenshot());

	console.log('Wrote public/favicon.svg, favicon.ico, apple-touch-icon.png, og-default.png');
} finally {
	await browser.close();
}
