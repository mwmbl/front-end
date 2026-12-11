<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.ts';

	// The small spaced-out capitals that introduce each part of the page.
	let { class: className, children, ...rest }: HTMLAttributes<HTMLHeadingElement> = $props();
</script>

<h2
	class={cn('text-unemphasized-2 text-center text-sm font-semibold tracking-[0.12em]', className)}
	{...rest}
>
	{@render children?.()}
</h2>
