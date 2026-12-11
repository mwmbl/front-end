<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.ts';

	// A titled part of an info page. `id` labels the section for assistive tech and gives it an anchor.
	let {
		id,
		title,
		class: className,
		description,
		actions,
		children
	}: {
		id: string;
		title: string;
		class?: string;
		/** Muted text under the heading. */
		description?: Snippet;
		/** Controls shown beside the heading, such as a filter. */
		actions?: Snippet;
		children?: Snippet;
	} = $props();
</script>

<section class={cn('flex flex-col gap-4', className)} aria-labelledby={id}>
	<div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
		<div class="flex min-w-0 flex-col gap-1.5">
			<h2 {id} class="text-2xl font-bold">{title}</h2>
			{#if description}
				<p class="text-unemphasized-2 max-w-2xl">{@render description()}</p>
			{/if}
		</div>
		{@render actions?.()}
	</div>
	{@render children?.()}
</section>
