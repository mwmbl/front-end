<script lang="ts">
	import type { Snippet } from 'svelte';

	// A status line under (or above) a hero heading.
	let { children }: { children: Snippet } = $props();
</script>

<span
	class="bg-card text-unemphasized-2 inline-flex flex-wrap items-center justify-center gap-2 rounded-full px-4.5 py-2 font-medium"
>
	{@render children()}
</span>
