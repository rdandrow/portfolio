import { contrastRatio, type Rgb } from './color';

// "Focus is always visible" (section 6). Unit-tested in tests/unit/focus.test.ts.

export interface FocusState {
	/** Tag, href, and accessible text, e.g. `a /about "About"`. */
	id: string;
	outlineStyle: string;
	outlineWidthPx: number;
	/** `null` when transparent. */
	outlineColor: Rgb | null;
	boxShadow: string;
	/** Nearest opaque ancestor background, which the outline is drawn against. */
	backdrop: Rgb;
}

/** WCAG 2.2 SC 1.4.11: non-text contrast for UI component states. */
export const minFocusContrast = 3;

/** Problems with the focused element's focus indicator; empty when it's clearly visible. */
export function focusIndicatorProblems(state: FocusState | null): string[] {
	if (!state) return ['nothing has focus'];

	const hasOutline = state.outlineStyle !== 'none' && state.outlineWidthPx > 0;
	const hasRing = state.boxShadow !== 'none';
	if (!hasOutline && !hasRing) return [`${state.id}: no visible focus indicator`];

	// The browser's default ring (`auto`) is drawn by the UA to be visible on any backdrop.
	if (!hasOutline || state.outlineStyle === 'auto') return [];

	if (!state.outlineColor) return [`${state.id}: focus outline is transparent`];

	const ratio = contrastRatio(state.outlineColor, state.backdrop);
	return ratio < minFocusContrast
		? [`${state.id}: focus outline contrast ${ratio.toFixed(2)}:1 is below ${minFocusContrast}:1`]
		: [];
}
