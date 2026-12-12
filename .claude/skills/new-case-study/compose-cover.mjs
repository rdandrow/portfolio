// Composes a case study cover: a screenshot centered as a framed window on the cover backing
// (--color-cover-mat in src/styles/global.css), at the size every cover uses.
//
//   node .claude/skills/new-case-study/compose-cover.mjs <screenshot> <out.png> [window width, default 2100]
//
// The window should leave at least 60px of backing on every side: lower the width for a tall
// screenshot. It prints where the window landed, and writes nothing if the margins are too
// small. The output is PNG only: a lossy format shifts the backing color away from the token.
/* global console, document, process -- a Node script; `document` is used inside the page. */
import { readFileSync } from 'node:fs';
import { extname, resolve } from 'node:path';

import { chromium } from '@playwright/test';

const FRAME = { width: 2400, height: 1256 };
const BACKING = '#dfe8e1';

const [screenshot, out, width = '2100'] = process.argv.slice(2);
const mimeTypes = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
const mime = screenshot && mimeTypes[extname(screenshot).toLowerCase()];
if (!screenshot || !out || !mime || extname(out).toLowerCase() !== '.png') {
	console.error('usage: compose-cover.mjs <screenshot.png|.jpg|.webp> <out.png> [window width]');
	process.exit(1);
}

const data = readFileSync(resolve(screenshot)).toString('base64');
const browser = await chromium.launch();
try {
	const page = await browser.newPage({ viewport: FRAME });
	await page.setContent(`
		<body style="margin:0;background:${BACKING};width:${FRAME.width}px;height:${FRAME.height}px;overflow:hidden;display:grid;place-items:center">
			<img src="data:${mime};base64,${data}" style="width:${Number(width)}px;border-radius:18px;border:2px solid rgba(17,41,31,.18);box-shadow:0 18px 44px rgba(17,41,31,.16)">
		</body>`);
	await page.waitForFunction(() => document.images[0].complete && document.images[0].naturalWidth > 0);
	const box = await page.locator('img').boundingBox();
	const margins = {
		left: Math.round(box.x),
		top: Math.round(box.y),
		right: Math.round(FRAME.width - box.x - box.width),
		bottom: Math.round(FRAME.height - box.y - box.height),
	};
	console.log(`${out}: backing around the window`, margins);
	if (Math.min(...Object.values(margins)) < 60) {
		console.error('Less than 60px of backing on one side: use a smaller window width. Nothing written.');
		process.exitCode = 1;
	} else {
		await page.screenshot({ path: resolve(out) });
	}
} finally {
	await browser.close();
}
