const RELATIVE = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
	['year', 365 * 24 * 60 * 60 * 1000],
	['month', 30 * 24 * 60 * 60 * 1000],
	['day', 24 * 60 * 60 * 1000],
	['hour', 60 * 60 * 1000],
	['minute', 60 * 1000],
	['second', 1000]
];

/** "3 days ago" — for timestamps shown as how long ago something happened rather than a raw date. */
export function relativeTime(timestamp: string): string {
	const elapsed = new Date(timestamp).getTime() - Date.now();
	if (Number.isNaN(elapsed)) return '';
	for (const [unit, ms] of UNITS) {
		if (Math.abs(elapsed) >= ms) return RELATIVE.format(Math.round(elapsed / ms), unit);
	}
	return 'just now';
}
