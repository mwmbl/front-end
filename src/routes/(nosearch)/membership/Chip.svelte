<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<span class="rounded-2xl bg-[#007a2e] px-3 py-1 text-sm font-semibold text-white">
	{@render children()}
</span>
