<script lang="ts">
	import type { Snippet } from 'svelte';
	import RiPlantLine from '~icons/ri/plant-line';

	import type { MembershipTier } from './+page.server';
	import { formatPrice, tierIcons } from './tiers';
	import Chip from './Chip.svelte';
	import IconTile from './IconTile.svelte';
	import Perk from './Perk.svelte';

	let {
		tier,
		chip,
		highlighted = false,
		action
	}: {
		tier: MembershipTier;
		chip?: string;
		// Outlined in green, with a gradient icon.
		highlighted?: boolean;
		action: Snippet;
	} = $props();

	const Icon = $derived(tierIcons[tier.tier] ?? RiPlantLine);
</script>

<article
	class={[
		'bg-card flex flex-col gap-6 rounded-2xl border-2 p-6 sm:p-8',
		highlighted ? 'border-(--mv-green) shadow-lg' : 'border-transparent'
	]}
>
	<div class="flex items-center gap-4">
		<IconTile tone={highlighted ? 'gradient' : 'green'}><Icon /></IconTile>
		<h3 class="flex-1 text-2xl font-bold">{tier.name}</h3>
		{#if chip}<Chip>{chip}</Chip>{/if}
	</div>
	<div class="flex items-baseline gap-2">
		<b class="font-display text-5xl leading-none font-extrabold">
			{formatPrice(tier.monthly_price_pence)}
		</b>
		<span class="text-unemphasized-2 text-lg">/ month</span>
	</div>
	<ul class="flex flex-1 flex-col gap-4 text-lg">
		{#each tier.perks as perk}
			<Perk {perk} />
		{/each}
	</ul>
	{@render action()}
</article>
