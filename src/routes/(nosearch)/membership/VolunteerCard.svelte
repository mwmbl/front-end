<script lang="ts">
	import type { VolunteerMembership, VolunteerTier } from './+page.server';
	import { formatDate, volunteerTierImages } from './tiers';
	import MoreLink from './MoreLink.svelte';
	import Perk from './Perk.svelte';
	import PerkCard from './PerkCard.svelte';

	let {
		volunteer,
		tier
	}: {
		volunteer: VolunteerMembership;
		tier: VolunteerTier | null;
	} = $props();

	const validUntil = $derived(formatDate(volunteer.valid_until));
</script>

<PerkCard title="{volunteer.name} volunteer" tone="bee">
	{#snippet icon()}
		<img src={volunteerTierImages[volunteer.tier]} alt="" class="size-7" />
	{/snippet}
	<p class="text-pretty">
		You earned this membership by crawling for Mwmbl. Thank you! It's valid until
		<b>{validUntil}</b>{#if tier}, and is extended each month you index at least
			{tier.min_results_per_day.toLocaleString('en-GB')} pages on {tier.days_per_month} days{/if}.
	</p>
	{#if tier}
		<ul class="flex flex-col gap-2.5 rounded-xl bg-(--mv-panel) p-5">
			{#each tier.perks as perk}
				<Perk {perk} />
			{/each}
		</ul>
	{/if}
	<MoreLink href="/account/stats">See your crawling stats</MoreLink>
</PerkCard>
