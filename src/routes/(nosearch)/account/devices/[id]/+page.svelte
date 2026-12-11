<script lang="ts">
	import { onMount } from 'svelte';
	import { Button } from '@/components/ui/button';
	import * as Card from '@/components/ui/card';
	import { Input } from '@/components/ui/input';
	import { Label } from '@/components/ui/label';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.ts';
	import { deviceName } from '#lib/devices.ts';
	import { relativeTime } from '#lib/time.ts';

	const { data, form } = $props();

	// The API lists days oldest first, which is the order the chart draws them.
	const days = $derived(data.activity?.results_daily ?? []);

	let canvas: HTMLCanvasElement | undefined = $state();
	let isDark = $state(false);

	// Chart.js takes its colours as options, so a theme change means rebuilding the chart.
	onMount(() => {
		const root = document.documentElement;
		const sync = () => (isDark = root.classList.contains('dark'));
		sync();
		const observer = new MutationObserver(sync);
		observer.observe(root, { attributes: true, attributeFilter: ['class'] });
		return () => observer.disconnect();
	});

	$effect(() => {
		if (!canvas) return;

		const currentDays = days;
		const target = canvas;
		const textColor = isDark ? '#e5e7eb' : '#374151';
		const gridColor = isDark ? '#374151' : '#e5e7eb';

		let chart: { destroy: () => void } | undefined;
		// The import is async, so the effect can be torn down before it resolves.
		let cancelled = false;

		(async () => {
			const { default: Chart } = await import('chart.js/auto');
			if (cancelled) return;

			Chart.defaults.font.size = 12;
			Chart.defaults.color = textColor;

			chart = new Chart(target, {
				type: 'bar',
				data: {
					labels: currentDays.map((day) => day.date),
					datasets: [
						{
							label: 'Results returned',
							data: currentDays.map((day) => day.results),
							backgroundColor: 'rgba(59, 130, 246, 0.8)',
							borderRadius: 2
						}
					]
				},
				options: {
					responsive: true,
					maintainAspectRatio: false,
					plugins: {
						legend: { display: false },
						tooltip: {
							callbacks: {
								label: (item) => `${Number(item.parsed.y).toLocaleString()} results`
							}
						}
					},
					scales: {
						x: { grid: { display: false }, ticks: { color: textColor } },
						y: {
							beginAtZero: true,
							ticks: {
								color: textColor,
								precision: 0,
								callback: (value) => Number(value).toLocaleString()
							},
							grid: { color: gridColor }
						}
					}
				}
			});
		})();

		return () => {
			cancelled = true;
			chart?.destroy();
		};
	});
</script>

<main class="flex w-full max-w-4xl flex-col gap-2 self-center px-6">
	<h2 class="-mx-2 text-3xl break-all">
		{data.device ? deviceName(data.device) : 'Device'}
	</h2>
	<p class="text-sm">
		<a href="/account/devices" class="text-accent-text underline">Back to your devices</a>
	</p>
	<hr class="my-2" />

	{#if form?.success === false && form?.error}
		<Card.Root role="alert" class="p-4 outline-red-100 outline-solid dark:outline-red-900">
			{form.error}
		</Card.Root>
	{/if}

	{#if data.problem}
		<Card.Root role="alert" class="p-4 outline-red-100 outline-solid dark:outline-red-900">
			{#if data.problem === 'unverified'}
				Devices need a verified email address. Verify yours on your account page, then come back.
			{:else}
				This device could not be loaded. Try again shortly.
			{/if}
		</Card.Root>
	{:else if data.device}
		{@const device = data.device}
		<div class="flex flex-row items-start gap-2">
			<dl class="flex flex-1 flex-col gap-1 text-sm">
				<div>
					<dt class="inline font-medium">Hostname:</dt>
					<dd class="inline break-all">{device.hostname}</dd>
				</div>
				<div>
					<dt class="inline font-medium">Crawler version:</dt>
					<dd class="inline">{device.crawler_version ?? '–'}</dd>
				</div>
				<div>
					<dt class="inline font-medium">First seen:</dt>
					<dd class="inline">{relativeTime(device.first_seen)}</dd>
				</div>
				<div>
					<dt class="inline font-medium">Last seen:</dt>
					<dd class="inline">{relativeTime(device.last_seen)}</dd>
				</div>
			</dl>
			<AlertDialog.Root>
				<AlertDialog.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							variant="ghost"
							size="icon"
							class="size-9"
							aria-label="Rename device"
						>
							<svg
								xmlns="http://www.w3.org/2000/svg"
								class="h-5 w-5"
								viewBox="0 0 20 20"
								fill="currentColor"
							>
								<path
									d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z"
								/>
							</svg>
						</Button>
					{/snippet}
				</AlertDialog.Trigger>
				<AlertDialog.Content>
					<form method="post" action="?/updateDevice">
						<AlertDialog.Header>
							<AlertDialog.Title>Rename Device</AlertDialog.Title>
							<AlertDialog.Description>
								Give this device a friendly name (e.g., "My Laptop", "Work PC")
							</AlertDialog.Description>
						</AlertDialog.Header>
						<div class="px-6 pb-2">
							<Label for="device-name">Device name</Label>
							<Input
								id="device-name"
								name="deviceName"
								type="text"
								placeholder="e.g. My Laptop"
								defaultValue={device.friendly_name ?? ''}
								class="mt-1"
							/>
						</div>
						<AlertDialog.Footer>
							<AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
							<AlertDialog.Action type="submit">Save name</AlertDialog.Action>
						</AlertDialog.Footer>
					</form>
				</AlertDialog.Content>
			</AlertDialog.Root>
			<AlertDialog.Root>
				<AlertDialog.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							variant="ghost"
							size="icon"
							class="size-9"
							aria-label="Remove device"
						>
							<svg
								xmlns="http://www.w3.org/2000/svg"
								class="h-5 w-5"
								viewBox="0 0 20 20"
								fill="currentColor"
							>
								<path
									fill-rule="evenodd"
									d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
									clip-rule="evenodd"
								/>
							</svg>
						</Button>
					{/snippet}
				</AlertDialog.Trigger>
				<AlertDialog.Content>
					<form method="post" action="?/hideDevice">
						<AlertDialog.Header>
							<AlertDialog.Title>Remove device</AlertDialog.Title>
							<AlertDialog.Description>
								This removes {deviceName(device)} from your list. Its history is kept, and it reappears
								if that crawler submits again.
							</AlertDialog.Description>
						</AlertDialog.Header>
						<AlertDialog.Footer>
							<AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
							<AlertDialog.Action type="submit">Remove</AlertDialog.Action>
						</AlertDialog.Footer>
					</form>
				</AlertDialog.Content>
			</AlertDialog.Root>
		</div>

		<h3 class="mt-4 text-xl">Statistics</h3>
		{#if data.activity}
			<dl class="flex flex-row gap-6 text-sm">
				<div>
					<dt>Last hour</dt>
					<dd class="text-base font-medium">
						{data.activity.results_last_hour.toLocaleString()}
					</dd>
				</div>
				<div>
					<dt>Last 24 hours</dt>
					<dd class="text-base font-medium">
						{data.activity.results_last_24h.toLocaleString()}
					</dd>
				</div>
				<div>
					<dt>Total</dt>
					<dd class="text-base font-medium">
						{data.activity.results_total.toLocaleString()}
					</dd>
				</div>
			</dl>
			<div class="h-64 w-full" role="img" aria-label="Bar chart of results returned per day">
				<canvas bind:this={canvas} class="h-full w-full"></canvas>
			</div>
			<table class="sr-only">
				<caption>Results returned per day</caption>
				<thead>
					<tr>
						<th scope="col">Date</th>
						<th scope="col">Results</th>
					</tr>
				</thead>
				<tbody>
					{#each days as day (day.date)}
						<tr>
							<td>{day.date}</td>
							<td>{day.results.toLocaleString()}</td>
						</tr>
					{/each}
				</tbody>
			</table>
			<p class="text-xs">
				Counted from when this feature was added; earlier results are not included.
			</p>
		{:else}
			<p class="text-sm">Statistics for this device are not available right now.</p>
		{/if}

		<h3 class="mt-4 text-xl">Recent errors</h3>
		<p class="text-sm">
			Errors this crawler hit and recovered from, newest first. Each distinct error is reported at
			most once an hour.
		</p>
		{#if data.errorsFailed}
			<Card.Root role="alert" class="p-4 outline-red-100 outline-solid dark:outline-red-900">
				Errors could not be loaded. Try again shortly.
			</Card.Root>
		{:else if data.errors.length === 0}
			<p class="text-sm">No errors reported.</p>
		{:else}
			<ul class="flex flex-col gap-2">
				{#each data.errors as error (error.id)}
					<li class="bg-muted flex flex-col gap-1 p-4">
						<span class="font-medium break-all">{error.exception_type}</span>
						<span class="font-mono text-sm break-words whitespace-pre-wrap">{error.message}</span>
						<span class="font-mono text-xs break-all">{error.location}</span>
						<span class="text-xs">
							{relativeTime(error.created_at)} · {error.context} · version {error.crawler_version}
						</span>
					</li>
				{/each}
			</ul>
		{/if}
	{/if}
</main>
