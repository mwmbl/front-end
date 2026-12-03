<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '$lib/utils';

	// The column every info page sits in: centred, readable width, generous gaps between sections.
	let { class: className, children, ...rest }: HTMLAttributes<HTMLElement> = $props();
</script>

<main
	class={cn('flex w-full max-w-5xl flex-col gap-10 self-center px-6 py-8', className)}
	{...rest}
>
	{@render children?.()}
</main>
