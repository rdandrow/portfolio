// Generates the favicon set and default Open Graph image from src/lib/site.ts, using the
// Chromium that Playwright already installs (no extra image dependencies).
//
//   npm run generate:images
//
// Rerun after changing the name, role, or accent color, and commit the output (public/
// and the placeholder cover in src/content/projects/).
import { writeFile } from 'node:fs/promises';

import { chromium } from '@playwright/test';

import { site } from '../src/lib/site.ts';

// Keep in sync with the light-mode --color-accent in src/styles/global.css
// (oklch(0.52 0.19 260)); white on it is 5.7:1.
// Hex here because favicon SVG renderers don't all support oklch.
const ACCENT = '#1961d4';

// TODO(user): placeholder mark (a check in a rounded square) until a real logo or
// monogram is chosen.
const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
	<rect width="32" height="32" rx="7" fill="${ACCENT}"/>
	<path d="M9 16.5l4.5 4.5L23 11.5" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;

const escapeHtml = (text: string) =>
	text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const ogHtml = `<!doctype html>
<html><body style="margin:0">
<div style="box-sizing:border-box;width:1200px;height:630px;padding:80px;display:flex;flex-direction:column;justify-content:space-between;background:#0f172a;color:#f1f5f9;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif">
	<div style="width:96px;height:12px;border-radius:6px;background:${ACCENT}"></div>
	<div>
		<div style="font-size:88px;font-weight:700;line-height:1.1">${escapeHtml(site.name)}</div>
		<div style="margin-top:24px;font-size:44px;color:#cbd5e1">${escapeHtml(site.role)}</div>
	</div>
	<div style="font-size:32px;color:#94a3b8">${escapeHtml(new URL(site.url).host)}</div>
</div>
</body></html>`;

const placeholderCoverHtml = `<!doctype html>
<html><body style="margin:0">
<div style="box-sizing:border-box;width:1200px;height:630px;display:flex;align-items:center;justify-content:center;background:repeating-linear-gradient(45deg,#e2e8f0 0 24px,#f1f5f9 24px 48px);font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif">
	<div style="padding:32px 48px;border-radius:16px;background:#fff;color:#334155;font-size:48px;font-weight:600;border:4px dashed ${ACCENT}">[Placeholder cover image]</div>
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
	await writeFile('public/og-default.png', await page.screenshot());

	// TODO(user): placeholder cover for the placeholder case study. Real case studies
	// should use a real (sanitized) screenshot or diagram instead.
	await page.setContent(placeholderCoverHtml);
	await writeFile('src/content/projects/placeholder-case-study-cover.png', await page.screenshot());

	console.log(
		'Wrote public/favicon.svg, favicon.ico, apple-touch-icon.png, og-default.png, ' +
			'src/content/projects/placeholder-case-study-cover.png',
	);
} finally {
	await browser.close();
}
