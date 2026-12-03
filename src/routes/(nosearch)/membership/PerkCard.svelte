<script lang="ts">
	import type { Snippet } from 'svelte';
	import IconTile from './IconTile.svelte';

	let {
		title,
		tone = 'green',
		icon,
		aside,
		children
	}: {
		title: string;
		tone?: 'green' | 'bee';
		icon: Snippet;
		// Shown at the end of the header row.
		aside?: Snippet;
		children: Snippet;
	} = $props();
</script>

<article class="bg-card flex flex-col gap-5 rounded-2xl p-6 sm:p-8">
	<div class="flex items-center gap-4">
		<IconTile {tone}>{@render icon()}</IconTile>
		<h3 class="flex-1 text-2xl font-bold">{title}</h3>
		{@render aside?.()}
	</div>
	{@render children()}
</article>
