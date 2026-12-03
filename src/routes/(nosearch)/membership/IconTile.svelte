<script lang="ts">
	import type { Snippet } from 'svelte';
	import { tv } from 'tailwind-variants';

	const tile = tv({
		base: 'grid shrink-0 place-items-center',
		variants: {
			tone: {
				green: 'bg-(--mv-green-soft) text-(--mv-link)',
				gradient: 'bg-brand-gradient text-[#0b3d1c]',
				bee: 'bg-[#fde3a6]',
				muted: 'bg-card text-unemphasized-2'
			},
			size: {
				md: 'size-12 rounded-2xl text-2xl',
				lg: 'size-20 rounded-3xl text-[2.5rem]'
			}
		}
	});

	let {
		tone = 'green',
		size = 'md',
		children
	}: {
		tone?: 'green' | 'gradient' | 'bee' | 'muted';
		size?: 'md' | 'lg';
		children: Snippet;
	} = $props();
</script>

<span class={tile({ tone, size })}>{@render children()}</span>
