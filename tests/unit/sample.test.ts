import { describe, expect, it } from 'vitest';

// Trivial check that the Vitest + Astro Vite config runner works end to end,
// per build order step 2 (section 8), before any feature code is written.
describe('vitest runner', () => {
	it('runs with Astro\'s Vite config', () => {
		expect(1 + 1).toBe(2);
	});
});
