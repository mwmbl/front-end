import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

// Shared surface for form fields (input, textarea, select) so they match the
// search box and buttons. Kept as a class string (not a CSS utility) so `cn()`
// can merge per-use overrides such as `rounded-b-none`.
export const fieldSurface = 'bg-field rounded-2xl border border-transparent';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChild<T> = T extends { child?: any } ? Omit<T, 'child'> : T;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChildren<T> = T extends { children?: any } ? Omit<T, 'children'> : T;
export type WithoutChildrenOrChild<T> = WithoutChildren<WithoutChild<T>>;
export type WithElementRef<T, U extends HTMLElement = HTMLElement> = T & {
	ref?: U | null;
};

// Favicons are fetched from DDG to preserve privacy.
// Making our own Favicon API would be possible too if we want that in the future.
export function faviconUrl(hostname: string) {
	return `https://icons.duckduckgo.com/ip2/${hostname}.ico`;
}
