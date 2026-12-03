<script lang="ts">
	import type { Snippet } from 'svelte';

	// One figure in a `StatGrid`: label, value and an optional note under it.
	let { label, value, note }: { label: string; value: string; note?: Snippet } = $props();
</script>

<div class="bg-card flex flex-col px-4 py-4">
	<dt class="text-unemphasized-2 text-sm">{label}</dt>
	<dd class="text-foreground mt-1 text-2xl font-bold tabular-nums">{value}</dd>
	{#if note}
		<dd class="text-unemphasized-2 mt-1 text-sm">{@render note()}</dd>
	{/if}
</div>
