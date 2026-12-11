<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.ts';

	// An info page's opening block: small capitals eyebrow, large title, muted intro.
	let {
		eyebrow,
		title,
		class: className,
		children
	}: {
		eyebrow?: string;
		title: string;
		class?: string;
		/** The intro text, under the title. */
		children?: Snippet;
	} = $props();
</script>

<section class={cn('flex max-w-2xl flex-col gap-3', className)}>
	{#if eyebrow}
		<p class="text-unemphasized-2 text-sm font-semibold tracking-wide uppercase">{eyebrow}</p>
	{/if}
	<h1 class="text-4xl font-bold tracking-tight">{title}</h1>
	{#if children}
		<p class="text-unemphasized-2 text-lg">{@render children()}</p>
	{/if}
</section>
