import { describe, expect, it } from 'vitest';

import { type FocusState, focusIndicatorProblems, isTransparentShadow } from '../../tests/e2e/support/focus';

// Step 8 keyboard suite: "focus is always visible" (section 6). Focus must *change*
// something visible: an outline or box-shadow ring the element doesn't have at rest. A
// solid outline must contrast ≥ 3:1 with what it's drawn against (WCAG 2.2 SC 1.4.11),
// with semi-transparent colors blended first.

const white = [255, 255, 255, 1] as const;
const accent = [25, 97, 212, 1] as const; // light-mode accent, 5.7:1 on white

const focused = (overrides: Partial<FocusState> = {}): FocusState => ({
	id: 'a /about "About"',
	domIndex: 12,
	outline: { style: 'solid', widthPx: 2, color: accent, signature: 'solid 2px rgb(25, 97, 212)' },
	boxShadow: 'none',
	backdropLayers: [white],
	resting: { outlineSignature: 'none 0px rgb(0, 0, 0)', boxShadow: 'none' },
	...overrides,
});

const noOutline = { style: 'none', widthPx: 0, color: null, signature: 'none 0px rgb(0, 0, 0)' };

describe('focusIndicatorProblems', () => {
	it('accepts a 2px solid accent outline on white that appears on focus', () => {
		expect(focusIndicatorProblems(focused())).toEqual([]);
	});

	it('reports when nothing has focus', () => {
		expect(focusIndicatorProblems(null)).toEqual(['nothing has focus']);
	});

	it('reports an element with no outline and no box-shadow', () => {
		expect(focusIndicatorProblems(focused({ outline: noOutline }))).toEqual([
			'a /about "About": no visible focus indicator',
		]);
	});

	it('reports an outline the element also has at rest (focus changes nothing)', () => {
		const outline = focused().outline;
		expect(
			focusIndicatorProblems(focused({ resting: { outlineSignature: outline.signature, boxShadow: 'none' } })),
		).toEqual(['a /about "About": no visible focus indicator']);
	});

	it('accepts a box-shadow ring that appears on focus', () => {
		expect(
			focusIndicatorProblems(focused({ outline: noOutline, boxShadow: 'rgb(25, 97, 212) 0px 0px 0px 2px' })),
		).toEqual([]);
	});

	it('rejects a decorative box-shadow the element has at rest', () => {
		const shadow = 'rgba(0, 0, 0, 0.05) 0px 1px 2px 0px';
		expect(
			focusIndicatorProblems(
				focused({
					outline: noOutline,
					boxShadow: shadow,
					resting: { outlineSignature: noOutline.signature, boxShadow: shadow },
				}),
			),
		).toEqual(['a /about "About": no visible focus indicator']);
	});

	it('rejects a fully transparent box-shadow (Tailwind ring placeholder)', () => {
		expect(
			focusIndicatorProblems(focused({ outline: noOutline, boxShadow: 'rgba(0, 0, 0, 0) 0px 0px 0px 0px' })),
		).toEqual(['a /about "About": no visible focus indicator']);
	});

	it("accepts the browser's default focus ring (outline-style: auto)", () => {
		expect(
			focusIndicatorProblems(focused({ outline: { style: 'auto', widthPx: 1, color: null, signature: 'auto 1px x' } })),
		).toEqual([]);
	});

	it('reports a transparent solid outline', () => {
		expect(focusIndicatorProblems(focused({ outline: { ...focused().outline, color: [25, 97, 212, 0] } }))).toEqual([
			'a /about "About": focus outline is transparent',
		]);
	});

	it('reports an outline below 3:1 against its backdrop', () => {
		expect(focusIndicatorProblems(focused({ outline: { ...focused().outline, color: [200, 200, 200, 1] } }))).toEqual([
			'a /about "About": focus outline contrast 1.67:1 is below 3:1',
		]);
	});

	it('blends a semi-transparent outline before measuring contrast', () => {
		// The accent at 30% over white is far paler than the solid accent.
		const problems = focusIndicatorProblems(focused({ outline: { ...focused().outline, color: [25, 97, 212, 0.3] } }));
		expect(problems).toHaveLength(1);
		expect(problems[0]).toMatch(/contrast 1\.\d+:1 is below 3:1/);
	});

	it('blends a semi-transparent backdrop over what is beneath it', () => {
		// White outline on 50% black over white (mid grey): ~4:1, passes; on solid black it would be 21:1.
		const problems = focusIndicatorProblems(
			focused({
				outline: { ...focused().outline, color: [255, 255, 255, 1] },
				backdropLayers: [[0, 0, 0, 0.5], white],
			}),
		);
		expect(problems).toEqual([]);
	});
});

describe('isTransparentShadow', () => {
	it.each([
		['none', true],
		['rgba(0, 0, 0, 0) 0px 0px 0px 0px', true],
		['rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px', true],
		['rgb(25, 97, 212) 0px 0px 0px 2px', false],
		['rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgb(25, 97, 212) 0px 0px 0px 2px', false],
		['oklch(0.52 0.19 260) 0px 0px 0px 2px', false],
		// A color format we can't parse is treated as visible, never silently as transparent.
		['currentcolor 0px 0px 0px 2px', false],
	])('%s → %s', (shadow, expected) => {
		expect(isTransparentShadow(shadow)).toBe(expected);
	});
});
