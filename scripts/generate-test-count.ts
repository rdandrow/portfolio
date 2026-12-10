// Writes src/data/test-suite.json, the browser test count in the home page hero.
//
//   npm run generate:test-count
//
// Rerun after adding or removing e2e tests or case studies; a unit test fails until you do.
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';

import { summarizeSuite } from '../src/lib/test-suite.ts';

const output = execFileSync('npx', ['playwright', 'test', '--list', '--reporter=json'], {
	encoding: 'utf8',
	maxBuffer: 64 * 1024 * 1024,
});
const { testsPerBrowser } = summarizeSuite(JSON.parse(output));

await writeFile('src/data/test-suite.json', `${JSON.stringify({ testsPerBrowser }, null, 2)}\n`);
console.log(`Wrote src/data/test-suite.json: ${testsPerBrowser} tests per browser`);
