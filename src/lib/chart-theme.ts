// Chart.js draws on a canvas, which can't read CSS custom properties, so charts take the theme's
// colours as concrete values. These resolve a token from app.css (e.g. '--chart-1') for the
// current theme; rebuild a chart after the theme changes.

let probe: HTMLSpanElement | null = null;

const clampByte = (channel: number) => Math.min(255, Math.max(0, Math.round(channel)));

/** The token as an `rgba()` string, with its alpha scaled by `alpha`. */
export function themeColor(token: string, alpha = 1): string {
	probe ??= Object.assign(document.createElement('span'), { hidden: true });
	if (!probe.isConnected) document.body.append(probe);
	// Mixing in sRGB makes the browser convert oklch() and friends for us, and scale the alpha.
	// Reading the colour back from a canvas instead is blocked by privacy.resistFingerprinting.
	probe.style.color = `color-mix(in srgb, var(${token}) ${alpha * 100}%, transparent)`;
	const css = getComputedStyle(probe).color;

	// Computed as `color(srgb 0.1 0.2 0.3 / 0.5)` (channels 0-1) or `rgb(26 51 77 / 0.5)` (0-255).
	const channels = css.match(/-?\d*\.?\d+(?:e-?\d+)?/g)!.map(Number);
	const scale = css.startsWith('color(') ? 255 : 1;
	const [r, g, b] = channels.slice(0, 3).map((channel) => clampByte(channel * scale));
	const a = channels[3] ?? 1;
	return `rgba(${r}, ${g}, ${b}, ${+a.toFixed(3)})`;
}

/** Call `redraw` whenever the light/dark theme changes; returns a function that stops watching. */
export function onThemeChange(redraw: () => void): () => void {
	const observer = new MutationObserver(redraw);
	observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
	return () => observer.disconnect();
}
