<script lang="ts">
	import type { Snippet } from 'svelte';

	import type { SeedSearchUsage, VolunteerMembership, VolunteerTier } from './+page.server';
	import { formatDate, volunteerTierImages } from './tiers';
	import Hero from './Hero.svelte';
	import IconTile from './IconTile.svelte';
	import Pill from './Pill.svelte';
	import SectionLabel from './SectionLabel.svelte';
	import SeedSearchCard from './SeedSearchCard.svelte';
	import VolunteerCard from './VolunteerCard.svelte';

	// Shown to users with a volunteer membership but no paid one; the page lists the paid tiers below.
	let {
		volunteer,
		tier,
		seedSearchUsage,
		seedSearchEnabled,
		status
	}: {
		volunteer: VolunteerMembership;
		tier: VolunteerTier | null;
		seedSearchUsage: SeedSearchUsage | null;
		seedSearchEnabled: boolean;
		// Checkout progress, shown above the heading.
		status?: Snippet;
	} = $props();

	const validUntil = $derived(formatDate(volunteer.valid_until));
</script>

<Hero title="You're a {volunteer.name}">
	{#snippet top()}
		{@render status?.()}
		<IconTile size="lg" tone="bee">
			<img src={volunteerTierImages[volunteer.tier]} alt="" class="size-12" />
		</IconTile>
	{/snippet}
	{#snippet lead()}
		Thank you for crawling for Mwmbl. Every page you index makes free, independent search better for
		everyone.
	{/snippet}
	{#if validUntil}
		<Pill>Valid until {validUntil}</Pill>
	{/if}
</Hero>

<div class="mx-auto w-full max-w-6xl px-4 sm:px-8">
	<SectionLabel class="mt-16 mb-6">YOUR PERKS</SectionLabel>
	<div class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] gap-6">
		<SeedSearchCard usage={seedSearchUsage} enabled={seedSearchEnabled} upgradeHref="#join" />
		<VolunteerCard {volunteer} {tier} />
	</div>
</div>
