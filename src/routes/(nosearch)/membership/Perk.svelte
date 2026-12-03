<script lang="ts">
	import RiCheckLine from '~icons/ri/check-line';
	import { perkParts } from './tiers';

	let { perk }: { perk: string } = $props();
</script>

<li class="grid grid-cols-[1.25rem_1fr] gap-3 leading-[1.45] text-pretty">
	<RiCheckLine class="mt-0.5 size-5 text-(--mv-check)" />
	<span>
		{#each perkParts(perk) as part}
			{#if part.bold}<b class="font-bold">{part.text}</b>{:else}{part.text}{/if}
		{/each}
	</span>
</li>
