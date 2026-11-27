import { describe, expect, it } from 'vitest';

import { contrastRatio } from '../../tests/e2e/support/color';

// Step 8 keyboard suite: a focus indicator must contrast ≥ 3:1 with its background
// (WCAG 2.2 SC 1.4.11 / 2.4.13). WCAG relative-luminance formula, test-first.

describe('contrastRatio', () => {
	it('is 21:1 for black on white', () => {
		expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
	});

	it('is 1:1 for identical colors', () => {
		expect(contrastRatio([45, 116, 232], [45, 116, 232])).toBeCloseTo(1, 5);
	});

	it('is symmetric', () => {
		expect(contrastRatio([255, 255, 255], [25, 97, 212])).toBeCloseTo(contrastRatio([25, 97, 212], [255, 255, 255]), 10);
	});

	it('matches the step 7 measurement for the old accent on white (4.398:1)', () => {
		// Lighthouse reported this as 4.39 (it truncates); the exact value is 4.398.
		expect(contrastRatio([45, 116, 232], [255, 255, 255])).toBeCloseTo(4.4, 2);
	});
});
