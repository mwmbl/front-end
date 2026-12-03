<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '@sveltejs/kit';
	import { Button } from '@/components/ui/button';
	import * as AlertDialog from '$lib/components/ui/alert-dialog';

	import RiDiscordLine from '~icons/ri/discord-line';
	import RiGlobalLine from '~icons/ri/global-line';
	import RiExternalLinkLine from '~icons/ri/external-link-line';
	import RiLoader4Line from '~icons/ri/loader-4-line';

	import type {
		Membership,
		MembershipTier,
		SeedSearchUsage,
		VolunteerMembership,
		VolunteerTier
	} from './+page.server';
	import { formatDate, formatPrice, tierIcons } from './tiers';
	import ErrorNote from './ErrorNote.svelte';
	import Hero from './Hero.svelte';
	import IconTile from './IconTile.svelte';
	import MoreLink from './MoreLink.svelte';
	import PerkCard from './PerkCard.svelte';
	import Pill from './Pill.svelte';
	import SectionLabel from './SectionLabel.svelte';
	import SeedSearchCard from './SeedSearchCard.svelte';
	import TierCard from './TierCard.svelte';
	import VolunteerCard from './VolunteerCard.svelte';

	// Members connect their Discord account from Polar's customer portal, which grants the members role.
	const POLAR_PORTAL_URL = 'https://polar.sh/mwmbl-foundation/portal';
	const DISCORD_URL = 'https://discord.gg/2BGSUYFdkD';

	let {
		data,
		membership,
		volunteer,
		form
	}: {
		data: {
			tiers: MembershipTier[];
			volunteerTier: VolunteerTier | null;
			seedSearchUsage: SeedSearchUsage | null;
			seedSearchEnabled: boolean;
		};
		membership: Membership;
		volunteer: VolunteerMembership | null;
		form: { error?: string } | null;
	} = $props();

	const tier = $derived(data.tiers.find((t) => t.tier === membership.tier));
	const TierIcon = $derived(tierIcons[membership.tier]);
	const cancelling = $derived(membership.cancel_at_period_end);
	const canUpgrade = $derived(
		!!tier && data.tiers.some((t) => t.monthly_price_pence > tier.monthly_price_pence)
	);

	const periodEnd = $derived(formatDate(membership.current_period_end));

	let actionError = $state<string | null>(null);
	const error = $derived(actionError ?? form?.error ?? null);

	let submitting = $state(false);
	// Both tiers are captured when the dialog opens, so its text stays put while it animates closed,
	// even after a successful change has reloaded `tier`.
	let change = $state<{ from: MembershipTier | undefined; to: MembershipTier } | null>(null);
	let changeOpen = $state(false);
	let cancelOpen = $state(false);
	const upgrading = $derived(
		!!change?.from && change.to.monthly_price_pence > change.from.monthly_price_pence
	);

	const submit: SubmitFunction = () => {
		submitting = true;
		actionError = null;
		return async ({ result, update }) => {
			if (result.type === 'failure') {
				actionError = (result.data?.error as string) ?? 'Something went wrong. Please try again.';
			}
			await update();
			submitting = false;
			changeOpen = false;
			cancelOpen = false;
		};
	};
</script>

<Hero
	title={cancelling
		? `Your ${tier?.name} membership ${periodEnd ? `ends on ${periodEnd}` : 'is ending'}`
		: `You're a ${tier?.name} member`}
>
	{#snippet top()}
		<IconTile size="lg" tone={cancelling ? 'muted' : 'gradient'}><TierIcon /></IconTile>
	{/snippet}
	{#snippet lead()}
		{#if cancelling}
			Your perks stay active until then. Changed your mind? Keep your membership and it will renew
			as normal{tier ? ` at ${formatPrice(tier.monthly_price_pence)} a month` : ''}.
		{:else}
			Thank you for supporting free, independent search. Your membership keeps the crawler running
			and the index growing.
		{/if}
	{/snippet}
	{#if cancelling}
		<form method="post" action="?/uncancel" use:enhance={submit}>
			<Button type="submit" variant="gradient" size="lg" disabled={submitting}>
				{#if submitting}<RiLoader4Line class="animate-spin" />{/if}
				Keep my membership
			</Button>
		</form>
	{:else if tier || periodEnd}
		<Pill>
			{#if tier}<span>{formatPrice(tier.monthly_price_pence)} / month</span>{/if}
			{#if tier && periodEnd}<span aria-hidden="true">·</span>{/if}
			{#if periodEnd}<span>Renews on {periodEnd}</span>{/if}
		</Pill>
	{/if}
</Hero>

<main class="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-8 sm:pb-16">
	{#if error}
		<ErrorNote class="mt-10">{error}</ErrorNote>
	{/if}

	<SectionLabel class="mt-16 mb-6">
		{cancelling && periodEnd ? `YOUR PERKS UNTIL ${periodEnd.toUpperCase()}` : 'YOUR PERKS'}
	</SectionLabel>

	<div class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] gap-6">
		<SeedSearchCard
			usage={data.seedSearchUsage}
			enabled={data.seedSearchEnabled}
			upgradeHref={canUpgrade && !cancelling ? '#change-level' : null}
		/>

		<PerkCard title="Members' Discord">
			{#snippet icon()}<RiDiscordLine />{/snippet}
			<p class="text-pretty">
				Chat with the team and other members in our members-only Discord channels. Connect your
				Discord account through Polar, who handle our payments, and you'll get access automatically.
			</p>
			<ol class="flex list-decimal flex-col gap-1.5 rounded-xl bg-(--mv-panel) py-4 pr-5 pl-10">
				<li>Sign in to Polar with the email address you joined with.</li>
				<li>Under <b>Benefits</b>, choose <b>Connect Discord</b>.</li>
			</ol>
			<div class="mt-auto flex flex-wrap gap-3">
				<Button
					href={POLAR_PORTAL_URL}
					target="_blank"
					rel="noopener"
					size="lg"
					class="min-w-40 flex-1"
				>
					Connect Discord <RiExternalLinkLine />
				</Button>
				<Button
					href={DISCORD_URL}
					target="_blank"
					rel="noopener"
					variant="secondary"
					size="lg"
					class="min-w-40 flex-1"
				>
					Open Discord
				</Button>
			</div>
		</PerkCard>

		{#if membership.tier === 'canopy'}
			<PerkCard title="Crawling">
				{#snippet icon()}<RiGlobalLine />{/snippet}
				<p class="text-pretty">
					We'll set up <b>1 million pages</b> a month of crawling against your username, and you'll appear
					on the crawler leaderboard. There's nothing you need to do.
				</p>
				<MoreLink href="/stats">See the leaderboard</MoreLink>
			</PerkCard>
		{/if}

		{#if volunteer}
			<VolunteerCard {volunteer} tier={data.volunteerTier} />
		{/if}
	</div>

	{#if !cancelling}
		<SectionLabel id="change-level" class="mt-16 mb-2 scroll-mt-8">CHANGE YOUR LEVEL</SectionLabel>
		<p class="text-unemphasized-2 mx-auto mb-6 max-w-xl text-center text-pretty">
			Changes take effect straight away. Your next invoice is adjusted for the rest of this billing
			period.
		</p>

		<section
			class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-6"
			aria-label="Membership levels"
		>
			{#each data.tiers as t (t.tier)}
				{@const current = t.tier === membership.tier}
				{@const higher = !!tier && t.monthly_price_pence > tier.monthly_price_pence}
				<TierCard tier={t} highlighted={current} chip={current ? 'Your level' : undefined}>
					{#snippet action()}
						{#if current}
							<Button variant="secondary" size="lg" disabled>Your current level</Button>
						{:else}
							<Button
								variant={higher ? 'gradient' : 'secondary'}
								size="lg"
								onclick={() => {
									change = { from: tier, to: t };
									changeOpen = true;
								}}
							>
								{higher ? 'Upgrade' : 'Downgrade'} to {t.name}
							</Button>
						{/if}
					{/snippet}
				</TierCard>
			{/each}
		</section>

		<div class="mt-14 flex flex-col items-center gap-1 text-center">
			<Button
				variant="link"
				class="text-unemphasized-2 font-medium underline"
				onclick={() => (cancelOpen = true)}
			>
				Cancel membership
			</Button>
			{#if periodEnd}
				<span class="text-unemphasized-2 text-sm">You'll keep your perks until {periodEnd}.</span>
			{/if}
		</div>
	{/if}
</main>

<AlertDialog.Root
	open={changeOpen}
	onOpenChange={(open) => {
		if (!submitting) changeOpen = open;
	}}
>
	<AlertDialog.Content class="bg-card rounded-2xl">
		<AlertDialog.Header>
			<AlertDialog.Title class="text-2xl font-bold">
				{upgrading ? 'Upgrade' : 'Downgrade'} to {change?.to.name}?
			</AlertDialog.Title>
			<AlertDialog.Description class="text-base">
				You'll move from {change?.from?.name}{change?.from
					? ` (${formatPrice(change.from.monthly_price_pence)} a month)`
					: ''}
				to {change?.to.name}{change
					? ` (${formatPrice(change.to.monthly_price_pence)} a month)`
					: ''}
				straight away. Your next invoice will be adjusted for the rest of this billing period.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={submitting}>Not now</AlertDialog.Cancel>
			<form method="post" action="?/change" use:enhance={submit} class="max-sm:w-full">
				<input type="hidden" name="tier" value={change?.to.tier} />
				<AlertDialog.Action type="submit" class="max-sm:w-full" disabled={submitting}>
					{#if submitting}<RiLoader4Line class="animate-spin" />{/if}
					{upgrading ? 'Upgrade' : 'Downgrade'} to {change?.to.name}
				</AlertDialog.Action>
			</form>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<AlertDialog.Root
	open={cancelOpen}
	onOpenChange={(open) => {
		if (!submitting) cancelOpen = open;
	}}
>
	<AlertDialog.Content class="bg-card rounded-2xl">
		<AlertDialog.Header>
			<AlertDialog.Title class="text-2xl font-bold">Cancel your membership?</AlertDialog.Title>
			<AlertDialog.Description class="text-base">
				Your {tier?.name} membership will end {periodEnd
					? `on ${periodEnd}`
					: 'at the end of this billing period'}, and you won't be charged again. You'll keep your
				perks until then.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={submitting}>Keep membership</AlertDialog.Cancel>
			<form method="post" action="?/cancel" use:enhance={submit} class="max-sm:w-full">
				<AlertDialog.Action
					type="submit"
					variant="destructive"
					class="max-sm:w-full"
					disabled={submitting}
				>
					{#if submitting}<RiLoader4Line class="animate-spin" />{/if}
					Cancel membership
				</AlertDialog.Action>
			</form>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
