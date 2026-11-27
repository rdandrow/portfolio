// WCAG 2.x contrast and alpha compositing. Unit-tested in tests/unit/color.test.ts.

export type Rgb = readonly [number, number, number];
/** sRGB channels 0–255 plus alpha 0–1. */
export type Rgba = readonly [number, number, number, number];

function relativeLuminance([r, g, b]: Rgb): number {
	const linear = (channel: number) => {
		const c = channel / 255;
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	};
	return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/** Contrast ratio between two sRGB colors, from 1 (identical) to 21 (black on white). */
export function contrastRatio(a: Rgb, b: Rgb): number {
	const [lighter, darker] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
	return (lighter + 0.05) / (darker + 0.05);
}

/** Source-over blend of one color onto an opaque one. */
export function blend([r, g, b, a]: Rgba, [br, bg, bb]: Rgb): Rgb {
	return [r * a + br * (1 - a), g * a + bg * (1 - a), b * a + bb * (1 - a)];
}

/**
 * The color you'd actually see through a stack of layers, nearest first (e.g. an
 * element's ancestors' backgrounds). Layers below the first opaque one are hidden; with
 * no opaque layer, the page canvas is white.
 */
export function composite(layers: readonly Rgba[]): Rgb {
	const firstOpaque = layers.findIndex(([, , , a]) => a >= 1);
	const visible = firstOpaque === -1 ? layers : layers.slice(0, firstOpaque + 1);
	return visible.toReversed().reduce<Rgb>((below, layer) => blend(layer, below), [255, 255, 255]);
}
