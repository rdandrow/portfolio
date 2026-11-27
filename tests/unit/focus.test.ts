import { describe, expect, it } from 'vitest';

import { type FocusState, focusIndicatorProblems } from '../../tests/e2e/support/focus';

// Step 8 keyboard suite: "focus is always visible" (section 6). A focused element needs
// an outline or box-shadow ring, and a solid outline must contrast ≥ 3:1 with what it's
// drawn against (WCAG 2.2 SC 1.4.11).

const white = [255, 255, 255] as const;
const accent = [25, 97, 212] as const; // light-mode accent, 5.7:1 on white

const focused = (overrides: Partial<FocusState> = {}): FocusState => ({
	id: 'a /about "About"',
	outlineStyle: 'solid',
	outlineWidthPx: 2,
	outlineColor: accent,
	boxShadow: 'none',
	backdrop: white,
	...overrides,
});

describe('focusIndicatorProblems', () => {
	it('accepts a 2px solid accent outline on white', () => {
		expect(focusIndicatorProblems(focused())).toEqual([]);
	});

	it('reports when nothing has focus', () => {
		expect(focusIndicatorProblems(null)).toEqual(['nothing has focus']);
	});

	it('reports an element with no outline and no box-shadow', () => {
		expect(focusIndicatorProblems(focused({ outlineStyle: 'none', outlineWidthPx: 0 }))).toEqual([
			'a /about "About": no visible focus indicator',
		]);
	});

	it('reports a zero-width outline as invisible', () => {
		expect(focusIndicatorProblems(focused({ outlineWidthPx: 0 }))).toEqual([
			'a /about "About": no visible focus indicator',
		]);
	});

	it('accepts a box-shadow ring instead of an outline', () => {
		expect(
			focusIndicatorProblems(focused({ outlineStyle: 'none', outlineWidthPx: 0, boxShadow: 'rgb(0, 0, 0) 0px 0px 0px 2px' })),
		).toEqual([]);
	});

	it("accepts the browser's default focus ring (outline-style: auto)", () => {
		expect(focusIndicatorProblems(focused({ outlineStyle: 'auto', outlineColor: null }))).toEqual([]);
	});

	it('reports a transparent solid outline', () => {
		expect(focusIndicatorProblems(focused({ outlineColor: null }))).toEqual([
			'a /about "About": focus outline is transparent',
		]);
	});

	it('reports an outline below 3:1 against its backdrop', () => {
		expect(focusIndicatorProblems(focused({ outlineColor: [200, 200, 200] }))).toEqual([
			'a /about "About": focus outline contrast 1.67:1 is below 3:1',
		]);
	});
});
