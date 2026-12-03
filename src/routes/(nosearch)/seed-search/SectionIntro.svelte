<script lang="ts">
	import type { Snippet } from 'svelte';

	// Eyebrow, heading and optional lead paragraph that open each section of the page.
	let {
		eyebrow,
		children,
		intro
	}: {
		eyebrow: string;
		// The heading text.
		children: Snippet;
		intro?: Snippet;
	} = $props();
</script>

<div class="flex flex-col gap-4">
	<p class="font-display text-unemphasized-2 text-sm font-extrabold tracking-widest uppercase">
		{eyebrow}
	</p>
	<h2 class="text-[clamp(1.9rem,4vw,2.9rem)] leading-tight font-extrabold">
		{@render children()}
	</h2>
	{#if intro}
		<p class="max-w-3xl text-xl leading-relaxed">{@render intro()}</p>
	{/if}
</div>
