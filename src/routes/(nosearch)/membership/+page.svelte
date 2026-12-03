<script lang="ts">
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import { goto, invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { mode } from 'mode-watcher';
	import { Button } from '@/components/ui/button';
	import BottomLinks from '@/components/custom/brand/BottomLinks.svelte';

	import RiCheckLine from '~icons/ri/check-line';
	import RiLoader4Line from '~icons/ri/loader-4-line';

	import type { MembershipTierId } from './+page.server';
	import ErrorNote from './ErrorNote.svelte';
	import Hero from './Hero.svelte';
	import MemberView from './MemberView.svelte';
	import Pill from './Pill.svelte';
	import SectionLabel from './SectionLabel.svelte';
	import TierCard from './TierCard.svelte';
	import VolunteerView from './VolunteerView.svelte';

	let { data, form } = $props();

	const popularTier: MembershipTierId = 'sapling';

	const loggedIn = $derived(data.loginStatus === 'assumeLoggedIn');
	const membership = $derived(data.membership);
	const volunteer = $derived(data.volunteer);
	const justPaid = $derived(page.url.searchParams.get('checkout') === 'success');

	let pendingTier = $state<MembershipTierId | null>(null);
	let checkoutError = $state<string | null>(null);
	const error = $derived(checkoutError ?? form?.error ?? null);

	// The membership is recorded when Polar's webhook arrives, which can lag the checkout redirect,
	// so poll for it for a little while.
	let waitingForWebhook = $state(false);
	onMount(() => {
		if (!justPaid || data.membership) return;
		waitingForWebhook = true;
		let attempts = 0;
		const poll = setInterval(async () => {
			attempts++;
			await invalidateAll();
			if (data.membership || attempts >= 10) {
				clearInterval(poll);
				waitingForWebhook = false;
				if (data.membership) goto('/membership', { replaceState: true, invalidateAll: false });
			}
		}, 2000);
		return () => clearInterval(poll);
	});

	async function openEmbeddedCheckout(checkoutUrl: string) {
		try {
			const { PolarEmbedCheckout } = await import('@polar-sh/checkout/embed');
			const checkout = await PolarEmbedCheckout.create(checkoutUrl, {
				theme: mode.current === 'dark' ? 'dark' : 'light'
			});
			checkout.addEventListener('success', (event) => {
				event.preventDefault();
				checkout.close();
				window.location.href = '/membership?checkout=success';
			});
		} catch {
			window.location.href = checkoutUrl;
		}
	}
</script>

<svelte:head>
	<title>{membership || volunteer ? 'Your membership' : 'Become a member'} – Mwmbl</title>
</svelte:head>

<div class="membership-page flex flex-col">
	{#snippet status()}
		{#if waitingForWebhook}
			<Pill>
				<RiLoader4Line class="animate-spin" /> Thank you! Setting up your membership…
			</Pill>
		{:else if justPaid}
			<Pill>
				<RiCheckLine class="text-(--mv-check)" /> Thank you! Your membership will appear here shortly
			</Pill>
		{:else if loggedIn && !volunteer}
			<Pill><RiCheckLine class="text-(--mv-check)" /> Your account is ready</Pill>
		{/if}
	{/snippet}

	{#if membership}
		<MemberView {data} {membership} {volunteer} {form} />
	{:else}
		{#if volunteer}
			<VolunteerView
				{volunteer}
				tier={data.volunteerTier}
				seedSearchUsage={data.seedSearchUsage}
				seedSearchEnabled={data.seedSearchEnabled}
				{status}
			/>
		{:else}
			<Hero title="We need you to help Mwmbl grow" top={status}>
				{#snippet lead()}
					Members are our roots, supporting ethical, free search — built in the open, by and for the
					people who use it.
				{/snippet}
			</Hero>
		{/if}

		<main class="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-8 sm:pb-16">
			<SectionLabel id="join" class="mt-16 mb-6 scroll-mt-8">
				{volunteer ? 'BECOME A PAYING MEMBER TOO' : 'PLANT YOUR SUPPORT'}
			</SectionLabel>

			{#if error}
				<ErrorNote class="mb-6">{error}</ErrorNote>
			{/if}

			<section
				class="grid grid-cols-[repeat(auto-fit,minmax(17rem,1fr))] gap-6"
				aria-label="Membership levels"
			>
				{#each data.tiers as tier (tier.tier)}
					{@const popular = tier.tier === popularTier}
					<TierCard {tier} highlighted={popular} chip={popular ? 'Popular' : undefined}>
						{#snippet action()}
							{#if !loggedIn}
								<Button
									variant={popular ? 'gradient' : 'secondary'}
									size="lg"
									href="/account?next=/membership"
								>
									Join as {tier.name}
								</Button>
							{:else}
								<form
									method="post"
									action="?/checkout"
									use:enhance={({ formData }) => {
										formData.set('embedOrigin', window.location.origin);
										pendingTier = tier.tier;
										checkoutError = null;
										return async ({ result, update }) => {
											if (result.type === 'success' && result.data?.checkoutUrl) {
												await openEmbeddedCheckout(result.data.checkoutUrl as string);
											} else if (result.type === 'failure') {
												checkoutError = (result.data?.error as string) ?? null;
											} else {
												await update();
											}
											pendingTier = null;
										};
									}}
								>
									<input type="hidden" name="tier" value={tier.tier} />
									<Button
										type="submit"
										variant={popular ? 'gradient' : 'secondary'}
										size="lg"
										class="w-full"
										disabled={pendingTier !== null}
									>
										{#if pendingTier === tier.tier}
											<RiLoader4Line class="animate-spin" />
										{/if}
										Join as {tier.name}
									</Button>
								</form>
							{/if}
						{/snippet}
					</TierCard>
				{/each}
			</section>

			<div class="mt-10 flex flex-col items-center gap-6 text-center">
				<p class="text-unemphasized-2 max-w-2xl text-lg text-pretty">
					<b class="font-bold">Seed Search</b> uses third-party sources to provide high-quality search
					results that are stored in our index, improving results for everyone.
				</p>
				<p class="text-unemphasized-2 max-w-2xl text-lg text-pretty">
					Cancel anytime. Mwmbl stays free for everyone — membership keeps it independent and
					ad-free. All funds go to support the development of free search through the non-profit
					Mwmbl Foundation.
				</p>
				<a href="/" class="text-lg font-medium text-(--mv-link) underline underline-offset-4">
					Not now — let me explore
				</a>
			</div>
		</main>
	{/if}
</div>

<footer class="mt-auto flex justify-center px-8 pb-8">
	<BottomLinks />
</footer>

<style>
	/* Sage ground with flag-green accents. Set on the root so the page background and header pick it up. */
	:global(:root:has(.membership-page)) {
		--background: oklch(0.955 0.02 145);
		--secondary: oklch(0.9 0.035 145);
		--muted: oklch(0.9 0.035 145);
		--border: oklch(0.9 0.03 145);
		/* Gradient buttons and highlights go green here. */
		--brand-gradient: linear-gradient(
			in oklab 130deg,
			oklch(0.94 0.1 105),
			oklch(0.86 0.14 130),
			oklch(0.78 0.15 150)
		);

		--mv-green: #009639;
		--mv-green-soft: oklch(0.94 0.045 150);
		--mv-panel: oklch(0.97 0.015 145);
		--mv-check: #009639;
		--mv-link: #007a2e;
	}
	:global(:root.dark:has(.membership-page)) {
		--background: oklch(0.2 0.015 150);
		--card: oklch(0.25 0.02 150);
		--secondary: oklch(0.32 0.03 150);
		--muted: oklch(0.32 0.03 150);
		--border: oklch(0.3 0.02 150);

		--mv-green-soft: oklch(0.32 0.06 150);
		--mv-panel: oklch(0.21 0.017 150);
		--mv-check: oklch(0.72 0.16 150);
		--mv-link: oklch(0.8 0.13 150);
	}

	/* Polar's embed script forces `color-scheme: normal` on its iframe. When that differs from the
	   checkout page's own scheme, the browser paints an opaque backdrop behind it instead of letting
	   the page show through, so match the iframe to the theme we asked Polar for. */
	:global(iframe[src*='embed=true'][src*='theme=dark']) {
		color-scheme: dark !important;
	}
	:global(iframe[src*='embed=true'][src*='theme=light']) {
		color-scheme: light !important;
	}
</style>
