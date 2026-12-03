<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		title,
		top,
		lead,
		children
	}: {
		title: string;
		// Above the heading: status and icon.
		top?: Snippet;
		lead: Snippet;
		// Below the lead: status pill or action.
		children?: Snippet;
	} = $props();
</script>

<section
	class="mx-auto flex max-w-3xl flex-col items-center gap-5 px-4 pt-10 text-center sm:px-8 sm:pt-16"
>
	{@render top?.()}
	<h1 class="text-4xl leading-snug! font-bold text-balance md:text-5xl lg:text-6xl">{title}</h1>
	<p class="text-unemphasized-2 text-lg text-pretty sm:text-xl">{@render lead()}</p>
	{@render children?.()}
</section>
