// Appends Lighthouse or coverage results to the GitHub Actions job summary.
//
//   node scripts/ci-summary.ts lighthouse   # after npm run lhci
//   node scripts/ci-summary.ts coverage     # after npm run test:coverage
//
// Writes to $GITHUB_STEP_SUMMARY in CI, or prints to stdout locally.
import { appendFile, readFile } from 'node:fs/promises';

import { coverageSummaryMarkdown, lighthouseSummaryMarkdown } from './lib/ci-summary.ts';

const kind = process.argv[2];

async function markdown(): Promise<string> {
	if (kind === 'lighthouse') {
		const manifest = await readFile('.lighthouseci/reports/manifest.json', 'utf8').catch(() => '[]');
		return lighthouseSummaryMarkdown(JSON.parse(manifest));
	}
	if (kind === 'coverage') {
		return coverageSummaryMarkdown(JSON.parse(await readFile('coverage/coverage-summary.json', 'utf8')));
	}
	throw new Error(`Usage: node scripts/ci-summary.ts <lighthouse|coverage> (got ${kind ?? 'nothing'})`);
}

const output = await markdown();
const summaryFile = process.env.GITHUB_STEP_SUMMARY;
if (summaryFile) await appendFile(summaryFile, `${output}\n`);
else console.log(output);
