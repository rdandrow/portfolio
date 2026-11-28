import { describe, expect, it } from 'vitest';

import { composite, contrastRatio } from '../../tests/e2e/support/color';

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
		expect(contrastRatio([255, 255, 255], [25, 97, 212])).toBeCloseTo(
			contrastRatio([25, 97, 212], [255, 255, 255]),
			10,
		);
	});

	it('matches the step 7 measurement for the old accent on white (4.398:1)', () => {
		// Lighthouse reported this as 4.39 (it truncates); the exact value is 4.398.
		expect(contrastRatio([45, 116, 232], [255, 255, 255])).toBeCloseTo(4.4, 2);
	});
});

describe('composite', () => {
	it('returns an opaque layer unchanged', () => {
		expect(composite([[10, 20, 30, 1]])).toEqual([10, 20, 30]);
	});

	it('blends a 50% black layer over white to mid grey', () => {
		const [r, g, b] = composite([
			[0, 0, 0, 0.5],
			[255, 255, 255, 1],
		]);
		expect([r, g, b].map(Math.round)).toEqual([128, 128, 128]);
	});

	it('stacks layers nearest-first and stops at the first opaque one', () => {
		// 50% white over an opaque black; the red underneath is hidden.
		const [r] = composite([
			[255, 255, 255, 0.5],
			[0, 0, 0, 1],
			[255, 0, 0, 1],
		]);
		expect(Math.round(r)).toBe(128);
	});

	it('falls back to a white canvas when no layer is opaque', () => {
		expect(composite([])).toEqual([255, 255, 255]);
		expect(composite([[0, 0, 0, 0]])).toEqual([255, 255, 255]);
	});
});
