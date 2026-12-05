
<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button } from '@/components/ui/button';
	import * as Card from '@/components/ui/card';
	import * as AlertDialog from '$lib/components/ui/alert-dialog';

	import RiArrowUpSLine from '~icons/ri/arrow-up-s-line';
	import RiArrowDownSLine from '~icons/ri/arrow-down-s-line';
	import RiDeleteBin5Line from '~icons/ri/delete-bin-5-line';

	const { data, form } = $props();

	const groupedVotes = $derived.by(() => {
		const groups = new Map();

		for (const vote of data.votes) {
			if (!groups.has(vote.query)) {
				groups.set(vote.query, []);
			}

			groups.get(vote.query).push(vote);
		}

		return Array.from(groups, ([query, votes]) => ({
			query,
			votes
		}));
	});
</script>

<main class="flex w-full max-w-2xl flex-col gap-2 self-center px-6">
	<h2 class="-mx-2 text-3xl">My votes</h2>

	<p class="text-sm">
		<a href="/account" class="text-accent-text underline">
			Back to your account
		</a>
	</p>

	<hr class="my-2" />

	{#if form?.success === false && form?.error}
		<Card.Root role="alert" class="p-4 outline-red-100 outline-solid dark:outline-red-900">
			{form.error}
		</Card.Root>
	{/if}

	{#if !data.loaded}
		<Card.Root role="alert" class="p-4 outline-red-100 outline-solid dark:outline-red-900">
			Your votes couldn't be loaded. Try again in a moment.
		</Card.Root>
	{:else if data.votes.length > 0}
		<p class="text-sm text-muted-foreground">
			{data.voteCount.toLocaleString()} votes in all, newest first.
		</p>

		<div class="mt-3 flex flex-col gap-6">
			{#each groupedVotes as group (group.query)}
				<section>
					<h3 class="mb-2 text-base font-semibold break-words">
						{group.query}
					</h3>

					<div class="divide-y divide-border border-y border-border">
						{#each group.votes as vote (vote.url)}
							<div class="flex items-start gap-3 py-3">
								<div
									class="mt-0.5 shrink-0"
									aria-label={vote.vote_type === 'upvote' ? 'Upvoted' : 'Downvoted'}
								>
									{#if vote.vote_type === 'upvote'}
										<RiArrowUpSLine class="size-5 text-blue-600" />
									{:else}
										<RiArrowDownSLine class="size-5 text-red-500" />
									{/if}
								</div>

								<div class="flex min-w-0 flex-1 flex-col gap-1">
									<a
										href={vote.url}
										target="_blank"
										rel="noopener noreferrer"
										class="font-medium text-accent-text underline decoration-transparent hover:decoration-current"
									>
										{vote.title || vote.url}
									</a>

									{#if vote.description}
										<p class="text-sm text-muted-foreground line-clamp-2">
											{vote.description}
										</p>
									{/if}

									<a
										href={vote.url}
										target="_blank"
										rel="noopener noreferrer"
										class="truncate text-xs text-muted-foreground hover:underline"
									>
										{vote.url}
									</a>
								</div>

								<AlertDialog.Root>
									<AlertDialog.Trigger>
										{#snippet child({ props })}
											<Button
												{...props}
												aria-label={`Delete your ${vote.vote_type} for ${vote.title || vote.url}`}
												variant="ghost"
												size="icon"
												class="size-8 shrink-0 text-muted-foreground hover:text-destructive"
											>
												<RiDeleteBin5Line class="size-4" />
											</Button>
										{/snippet}
									</AlertDialog.Trigger>

									<AlertDialog.Content>
										<AlertDialog.Header>
											<AlertDialog.Title>Delete vote?</AlertDialog.Title>
											<AlertDialog.Description>
												This permanently removes your {vote.vote_type} for
												<code>{vote.url}</code> on query
												<code>{vote.query}</code>.
											</AlertDialog.Description>
										</AlertDialog.Header>

										<AlertDialog.Footer>
											<AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
											<form method="post" action="?/deleteVote" use:enhance>
												<input type="hidden" name="url" value={vote.url} />
												<input type="hidden" name="query" value={vote.query} />
												<AlertDialog.Action class="bg-red-600" type="submit">
													Delete vote
												</AlertDialog.Action>
											</form>
										</AlertDialog.Footer>
									</AlertDialog.Content>
								</AlertDialog.Root>
							</div>
						{/each}
					</div>
				</section>
			{/each}
		</div>

		{#if data.pageCount > 1}
			<nav class="mt-4 flex items-center justify-between text-sm" aria-label="Vote pages">
				{#if data.page > 1}
					<a href={`?page=${data.page - 1}`} class="text-accent-text underline">Newer</a>
				{:else}
					<span></span>
				{/if}

				<span>Page {data.page} of {data.pageCount}</span>

				{#if data.page < data.pageCount}
					<a href={`?page=${data.page + 1}`} class="text-accent-text underline">Older</a>
				{:else}
					<span></span>
				{/if}
			</nav>
		{/if}
	{:else}
		<p class="text-sm">No votes yet.</p>
	{/if}
</main>
