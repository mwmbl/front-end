// Chart.js draws on a canvas, which can't read CSS custom properties, so charts take the theme's
// colours as concrete values. These resolve a token from app.css (e.g. '--chart-1') for the
// current theme; rebuild a chart after the theme changes.

let probe: HTMLSpanElement | null = null;
let pixel: CanvasRenderingContext2D | null = null;

/** The token as an `rgba()` string, with its alpha scaled by `alpha`. */
export function themeColor(token: string, alpha = 1): string {
	probe ??= Object.assign(document.createElement('span'), { hidden: true });
	if (!probe.isConnected) document.body.append(probe);
	probe.style.color = `var(${token})`;
	const css = getComputedStyle(probe).color;

	// Paint it to get plain sRGB: the computed value may be oklch() or another modern syntax.
	pixel ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
	if (!pixel) return css;
	pixel.clearRect(0, 0, 1, 1);
	pixel.fillStyle = css;
	pixel.fillRect(0, 0, 1, 1);
	const [r, g, b, a] = pixel.getImageData(0, 0, 1, 1).data;
	return `rgba(${r}, ${g}, ${b}, ${+((a / 255) * alpha).toFixed(3)})`;
}

/** Call `redraw` whenever the light/dark theme changes; returns a function that stops watching. */
export function onThemeChange(redraw: () => void): () => void {
	const observer = new MutationObserver(redraw);
	observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
	return () => observer.disconnect();
}
