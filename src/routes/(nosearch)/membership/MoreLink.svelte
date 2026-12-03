<script lang="ts">
	import type { Snippet } from 'svelte';
	import RiArrowRightLine from '~icons/ri/arrow-right-line';

	// The "find out more" link at the foot of a perk card.
	let { href, children }: { href: string; children: Snippet } = $props();
</script>

<a
	{href}
	class="mt-auto inline-flex items-center gap-1.5 self-start font-semibold text-(--mv-link)"
>
	{@render children()}
	<RiArrowRightLine />
</a>
