<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.ts';

	// A row of figures in one bordered panel, cells split by hairlines. Holds `Stat`s; pass the
	// column count for each breakpoint in `class`.
	let { class: className, children, ...rest }: HTMLAttributes<HTMLDListElement> = $props();
</script>

<dl
	class={cn(
		'bg-border grid grid-cols-1 gap-px overflow-hidden rounded-xl border sm:grid-cols-2',
		className
	)}
	{...rest}
>
	{@render children?.()}
</dl>
