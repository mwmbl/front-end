<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.ts';

	import RiLockFill from '~icons/ri/lock-fill';
	import RiLockUnlockFill from '~icons/ri/lock-unlock-fill';
	import RiArrowDropRightLine from '~icons/ri/arrow-drop-right-line';

	import VoteButtons from './VoteButtons.svelte';
	import { segmentsToPlainText } from '#lib/highlight.ts';

	let {
		result,
		query,
		allResults
	}: {
		result: {
			title: Array<{ value: string; is_bold: boolean }>;
			extract: Array<{ value: string; is_bold: boolean }>;
			url: string;
			source: string;
			votes:
				| { upvotes: number; downvotes: number; user_vote: null | 'upvote' | 'downvote' }
				| undefined;
		};
		query?: string;
		// The full result set shown for this query, in display order. Sent along with a vote so
		// LTR/eval get the whole candidate list and ranking, not just the result that got a vote.
		allResults: Array<{
			title: Array<{ value: string; is_bold: boolean }>;
			extract: Array<{ value: string; is_bold: boolean }>;
			url: string;
			source: string;
		}>;
	} = $props();

	import { localStorageOptions } from '@/localStorageOptions.svelte';
	import { cn, faviconUrl } from '#lib/utils.ts';
	let { options } = localStorageOptions;

	// Only reserve the vote-buttons column when they'll actually render, so the
	// card doesn't keep a blank right-pad while the voting interface is hidden.
	let showVotes = $derived(result.votes !== undefined && options.showVotingInterface);

	// `google` and `user` mark how a page first entered the Mwmbl index, not where the result came from.
	const SOURCE_LABELS: Record<string, string> = {
		mwmbl: 'Mwmbl',
		google: 'Mwmbl',
		user: 'Mwmbl',
		wikipedia: 'Wikipedia',
		eusp: 'EUSP',
		commons: 'Wikimedia Commons'
	};
	let sourceLabel = $derived(result.source ? (SOURCE_LABELS[result.source] ?? result.source) : '');

	let urlSegments = $derived(result.url.replace(/.*:\/\//, '').split('/'));

	let plainTitle = $derived(segmentsToPlainText(result.title));
	let plainExtract = $derived(segmentsToPlainText(result.extract));
	let plainSearchResults = $derived(
		allResults.map((other) => ({
			url: other.url,
			title: segmentsToPlainText(other.title),
			extract: segmentsToPlainText(other.extract),
			source: other.source
		}))
	);

	let favicon = $derived.by(() => {
		try {
			return faviconUrl(new URL(result.url).hostname);
		} catch {
			return '';
		}
	});
</script>

<a href={result.url} class="group max-w-full" target={options.openInNewTab ? '_blank' : '_self'}>
	<Card.Root
		class={cn(
			'grid w-full flex-col gap-2 p-0',
			showVotes ? 'grid-cols-[minmax(0,1fr)_4rem]' : 'grid-cols-1'
		)}
	>
		<div class="flex min-w-0 flex-col gap-2 p-4">
			<div
				class="text-unemphasized-2 grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-2 leading-snug font-medium group-hover:underline"
			>
				<div class="bg-secondary mr-3 min-h-8 min-w-8 rounded-xl p-2">
					{#if favicon}
						<img src={favicon} alt="" class="h-4 w-4" />
					{/if}
				</div>
				<div class="flex flex-row flex-wrap items-center">
					{#if result.url.startsWith('https')}
						<RiLockFill class="mr-1 h-4" />
					{:else if result.url.startsWith('http')}
						<RiLockUnlockFill class="mr-1 h-4" />
					{/if}
					{#each urlSegments as urlSegment, index}
						<span class="min-w-0 break-words">{urlSegment}</span>
						{#if index < urlSegments.length - 1}
							<RiArrowDropRightLine class="relative top-0.5 min-w-4" />
						{/if}
					{/each}
				</div>
				{#if sourceLabel}
					<!-- inline-block stops the card's hover underline reaching the badge text -->
					<div class="self-start">
						<span
							class="bg-secondary text-secondary-foreground inline-block rounded-full px-2 py-0.5 text-xs font-medium"
							title="Result source"
						>
							{sourceLabel}
						</span>
					</div>
				{/if}
			</div>
			<Card.Title class="text-accent-text leading-normal font-medium break-words">
				{#each result.title as titleSegment}
					{#if titleSegment.is_bold}
						<strong>{titleSegment.value}</strong>
					{:else}
						{titleSegment.value}
					{/if}
				{/each}
			</Card.Title>
			<Card.Description class="text-unemphasized-2 break-words">
				{#each result.extract as extractSegment}
					{#if extractSegment.is_bold}
						<strong>{extractSegment.value}</strong>
					{:else}
						{extractSegment.value}
					{/if}
				{/each}
			</Card.Description>
		</div>
		{#if showVotes}
			<VoteButtons
				url={result.url}
				{query}
				title={plainTitle}
				extract={plainExtract}
				searchResults={plainSearchResults}
				votes={result.votes}
			/>
		{/if}
	</Card.Root>
</a>
