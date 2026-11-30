<script lang="ts">
	import { Button } from '@/components/ui/button';
	import * as Popover from '@/components/ui/popover';

	import RiEqualizer2Line from '~icons/ri/equalizer-2-line';
	import RiLinksLine from '~icons/ri/links-line';
	import Search from '@/components/custom/search/SearchBar.svelte';
	import SearchResult from '@/components/custom/search/SearchResult.svelte';
	import Options from '@/components/custom/menu/Options.svelte';
	import MobileMenu from '@/components/custom/menu/MobileMenu.svelte';
	import SignInButton from '@/components/custom/menu/SignInButton.svelte';
	import Cta from '@/components/custom/brand/CTA.svelte';
	import SeedSearchCta from '@/components/custom/brand/SeedSearchCTA.svelte';
	import MembershipCta from '@/components/custom/brand/MembershipCTA.svelte';
	import BottomLinks from '@/components/custom/brand/BottomLinks.svelte';
	import WikipediaCard from '@/components/custom/search/WikipediaCard.svelte';
	import SeedSearchToggle from '@/components/custom/search/SeedSearchToggle.svelte';
	import SeedCrawlPanel from '@/components/custom/search/SeedCrawlPanel.svelte';
	import ImageStrip from '@/components/custom/search/ImageStrip.svelte';
	import Widgets from '@/components/custom/search/widgets/Widgets.svelte';

	let { data } = $props();

	const wikipediaCard = $derived(
		data.results.length > 0 && data.results[0].url.startsWith('https://en.wikipedia.org/wiki/')
	);

	const results = $derived(!wikipediaCard ? data.results : data.results.slice(1));

	// The API's position counts the Wikipedia card's result, which isn't in `results`.
	const stripFirst = $derived(data.imagesPosition === 0);
	const stripAfter = $derived(wikipediaCard ? data.imagesPosition - 1 : data.imagesPosition);

	// For arithmetic the API searches "calculator" instead, as the query has nothing to search for.
	const calculation = $derived(data.widgets.some((widget) => widget.type === 'calculation'));
</script>

<svelte:head>
	<title>{data.query} - Mwmbl</title>
</svelte:head>

<div class="header-grid mx-auto w-full max-w-(--breakpoint-xl) justify-center gap-4 p-5">
	<header class="contents">
		<a
			href="/"
			class="col-start-1 flex flex-row items-center gap-4 max-lg:row-start-1 lg:justify-self-end"
		>
			<h1 class="contents">
				<img src="/logo.svg" alt="mwmbl" class="h-12" />
				<img src="/mwmbl-text.svg" alt="" class="h-6 lg:hidden dark:invert" />
			</h1>
		</a>
		<div class="max-lg:row-start-2">
			<Search query={data.query} />
		</div>
		<div class="flex flex-row gap-6 justify-self-end max-lg:col-start-1 max-lg:row-start-1">
			<div class="hidden lg:contents">
				<SignInButton loginStatus={data.loginStatus} />
			</div>
			<MobileMenu loginStatus={data.loginStatus} />
		</div>
		<div class="mb-0 flex flex-row gap-4 max-lg:row-start-3 lg:col-start-2 lg:col-end-2">
			<!-- <Button href="/" variant="secondary" class="flex flex-row items-center gap-2 dark:bg-muted">
				<RiLinksLine class="min-h-5 min-w-5 text-black dark:text-white" />
				Submit URL
			</Button> -->
			<Button
				href="/domain-submissions"
				variant="secondary"
				class="dark:bg-muted flex flex-row items-center gap-2"
			>
				<RiLinksLine class="min-h-5 min-w-5 text-black dark:text-white" />
				Submit Domain
			</Button>
			<Popover.Root>
				<Popover.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							variant="secondary"
							class="max-lg:hidde dark:bg-muted ml-auto flex flex-row items-center gap-2"
						>
							<RiEqualizer2Line class="min-h-5 min-w-5 text-black dark:text-white" />
							Options
						</Button>
					{/snippet}
				</Popover.Trigger>
				<Popover.Content class="mt-2"><Options /></Popover.Content>
			</Popover.Root>
		</div>
	</header>

	<hr class="absolute top-52 left-0 w-screen lg:top-36" />

	<main class="mt-4 flex w-full flex-col gap-4 lg:col-start-2 lg:col-end-2">
		<div class="flex flex-row flex-wrap items-center justify-between gap-x-4 gap-y-2">
			<p class="text-muted-foreground text-xs">
				{#if data.searchMode === 'seed'}
					Using Seed Search (Mwmbl + EUSP){#if data.seedUsage}
						· {data.seedUsage.usage} of {data.seedUsage.limit} this month{/if}
				{:else if data.seedFallback === 'quota' && !data.searchFailed}
					Seed Search quota used up. Showing standard results.
				{:else if data.seedFallback === 'error' && !data.searchFailed}
					Seed Search unavailable. Showing standard results.
				{:else if data.seedFallback === 'cross-site' && !data.searchFailed}
					Opened from another site, so showing standard results. Search again to use Seed Search.
				{/if}
			</p>
			<SeedSearchToggle
				loginStatus={data.loginStatus}
				enabled={data.seedSearchEnabled}
				quotaExhausted={data.seedSearchQuotaExhausted || data.seedQuotaHit}
			/>
		</div>
		<Widgets widgets={data.widgets} query={data.query ?? ''} />
		{#snippet imageStrip()}
			<!-- Keyed so a new search starts collapsed, with no sizes or failures from the last one. -->
			{#key data.query}
				<ImageStrip
					images={data.images}
					displayCount={data.imagesDisplayCount}
					seed={data.searchMode === 'seed'}
				/>
			{/key}
		{/snippet}
		{#if stripFirst}
			{@render imageStrip()}
		{/if}
		{#if calculation && data.results.length > 0}
			<h2 class="text-muted-foreground -mb-2 text-sm font-medium">Calculators on the web</h2>
		{/if}
		{#if wikipediaCard}
			<WikipediaCard result={data.results[0]} query={data.query} />
		{/if}
		{#each results as result, index}
			{#if !stripFirst && index === stripAfter}
				{@render imageStrip()}
			{/if}
			<SearchResult {result} query={data.query} />
		{/each}
		{#if !stripFirst && stripAfter >= results.length}
			{@render imageStrip()}
		{/if}
		{#if data.searchFailed}
			<div class="flex justify-center p-4">
				<h2 class="text-2xl font-semibold">
					Search is unavailable right now. Try again in a minute.
				</h2>
			</div>
		{:else if results.length === 0}
			<div class="flex justify-center p-4">
				<h2 class="text-2xl font-semibold">No results found</h2>
			</div>
		{/if}
		{#if data.searchMode === 'seed' && data.pagesIndexed != null}
			<p class="text-muted-foreground text-center text-xs">
				{#if data.pagesIndexed > 0}
					Seed Search added {data.pagesIndexed} new {data.pagesIndexed === 1 ? 'page' : 'pages'} to the
					Mwmbl index, improving results for everyone.
				{:else}
					Seed Search added no new pages to the Mwmbl index for this query.
				{/if}
			</p>
		{/if}
	</main>

	<section class="max-w-sm lg:col-start-3 lg:col-end-3 lg:mt-4">
		<hr class="mt-3 mb-6 lg:hidden" />
		{#if data.searchMode === 'seed' && data.query}
			<SeedCrawlPanel
				query={data.query}
				initialCrawl={data.seedCrawl}
				attempt={data.seedCrawlAttempt}
			/>
		{/if}
		{#if (data.seedSearchQuotaExhausted || data.seedQuotaHit) && !data.hasMembership}
			<MembershipCta />
		{:else if data.seedSearchEnabled || data.seedSearchQuotaExhausted || data.seedQuotaHit}
			<Cta />
		{:else}
			<SeedSearchCta loginStatus={data.loginStatus} />
		{/if}
		<BottomLinks class="lg:justify-end" />
	</section>
</div>

<style>
	.header-grid {
		display: grid;
		grid-template-columns: minmax(16rem, 46rem);
		/* The search bar's row grows to make room for its completions, so rows can't share space equally */
		grid-template-rows: 3rem minmax(3rem, auto) 3rem;
	}
	@media (min-width: 1024px) {
		.header-grid {
			display: grid;
			grid-template-columns: minmax(3rem, 8rem) minmax(32rem, 46rem) 1fr;
			grid-template-rows: minmax(3rem, auto) 3rem;
		}
	}
</style>
