<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.ts';

	let { class: className, children }: { class?: string; children: Snippet } = $props();
</script>

<div role="alert" class={cn('bg-card text-destructive rounded-2xl p-4 text-center', className)}>
	{@render children()}
</div>
