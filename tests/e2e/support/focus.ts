import { blend, composite, contrastRatio, type Rgba } from './color';

// "Focus is always visible" (section 6). Unit-tested in tests/unit/focus.test.ts.

export interface FocusState {
	/** Tag, href, and accessible text, e.g. `a /about "About"`. For messages only. */
	id: string;
	/** Position in document order (index in `document.querySelectorAll('*')`). */
	domIndex: number;
	outline: {
		style: string;
		widthPx: number;
		/** `null` if the browser couldn't resolve it (e.g. `auto`'s UA color). */
		color: Rgba | null;
		/** `style width color` as computed, to compare against the element at rest. */
		signature: string;
	};
	boxShadow: string;
	/** Ancestor background colors, nearest first, which the outline is drawn against. */
	backdropLayers: Rgba[];
	/** The same element's outline and box-shadow before it had focus. */
	resting: { outlineSignature: string; boxShadow: string };
}

/** WCAG 2.2 SC 1.4.11: non-text contrast for UI component states. */
export const minFocusContrast = 3;

/** True when a computed `box-shadow` draws nothing: `none`, or every shadow color has alpha 0. */
export function isTransparentShadow(shadow: string): boolean {
	if (shadow === 'none') return true;
	const colors = shadow.match(/(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\([^)]*\)|#[0-9a-f]{3,8}\b/gi) ?? [];
	return colors.length > 0 && colors.every((color) => /^rgba\([^)]*,\s*0(?:\.0+)?\)$/i.test(color));
}

/**
 * Problems with the focused element's focus indicator; empty when focus visibly changes
 * the element. An outline or ring it already has at rest doesn't count.
 */
export function focusIndicatorProblems(state: FocusState | null): string[] {
	if (!state) return ['nothing has focus'];
	const { outline, resting } = state;

	const outlineShown =
		outline.style !== 'none' && outline.widthPx > 0 && outline.signature !== resting.outlineSignature;
	const ringShown = state.boxShadow !== resting.boxShadow && !isTransparentShadow(state.boxShadow);
	if (!outlineShown && !ringShown) return [`${state.id}: no visible focus indicator`];

	// The browser's default ring (`auto`) is drawn by the UA to be visible on any backdrop;
	// a ring's contrast isn't measured.
	if (!outlineShown || outline.style === 'auto') return [];

	if (!outline.color || outline.color[3] === 0) return [`${state.id}: focus outline is transparent`];

	const backdrop = composite(state.backdropLayers);
	const ratio = contrastRatio(blend(outline.color, backdrop), backdrop);
	return ratio < minFocusContrast
		? [`${state.id}: focus outline contrast ${ratio.toFixed(2)}:1 is below ${minFocusContrast}:1`]
		: [];
}
