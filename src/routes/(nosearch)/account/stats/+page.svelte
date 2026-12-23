<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { describeMonths, wholeMonthsBetween } from '#lib/member-duration.ts';
	import { onThemeChange, themeColor } from '#lib/chart-theme.ts';
	import { deviceName } from '#lib/devices.ts';
	import { relativeTime } from '#lib/time.ts';
	import PageContainer from '@/components/custom/layout/PageContainer.svelte';
	import PageHeader from '@/components/custom/layout/PageHeader.svelte';
	import * as Card from '@/components/ui/card';

	export let data;

	$: joined = data.dateJoined ? new Date(data.dateJoined) : null;
	$: signedUpAgo = joined ? describeMonths(wholeMonthsBetween(joined, new Date())) : null;

	let canvas: HTMLCanvasElement | undefined;
	let chart: { destroy: () => void } | undefined;
	let destroyed = false;

	// Chart.js takes its colours as options, so a theme change means rebuilding the chart.
	async function drawChart() {
		const { default: Chart } = await import('chart.js/auto');
		// The import is async, so the component may be gone before it resolves.
		if (destroyed || !canvas) return;

		const textColor = themeColor('--unemphasized-2');
		const gridColor = themeColor('--border');

		chart?.destroy();
		chart = new Chart(canvas, {
			type: 'bar',
			data: {
				labels: data.chartLabels,
				datasets: [
					{
						label: 'Results indexed',
						data: data.chartData.indexed,
						backgroundColor: themeColor('--chart-1', 0.9),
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
					x: {
						grid: { display: false },
						ticks: { color: textColor, maxTicksLimit: 8 }
					},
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
	}

	onMount(() => {
		drawChart();
		return onThemeChange(drawChart);
	});

	onDestroy(() => {
		destroyed = true;
		chart?.destroy();
	});
</script>

<PageContainer>
	<PageHeader eyebrow="Your account" title="{data.username}'s stats" />

	<div>
		<div
			class="grid gap-6 sm:grid-cols-2 {data.supporterMonths ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}"
		>
			<div class="bg-card rounded-2xl border p-6">
				<h2 class="text-unemphasized-2 mb-2 text-lg font-medium">Signed Up</h2>
				{#if joined}
					<p class="text-3xl font-bold">{signedUpAgo}</p>
					<p class="text-unemphasized-2 mt-1 text-sm">
						ago, in {joined.getUTCFullYear()}
					</p>
				{:else}
					<p class="text-3xl font-bold">&mdash;</p>
				{/if}
			</div>
			{#if data.supporterMonths}
				<div class="bg-card rounded-2xl border p-6">
					<h2 class="text-unemphasized-2 mb-2 text-lg font-medium">Paying Supporter</h2>
					<p class="text-3xl font-bold">{describeMonths(data.supporterMonths)}</p>
					<p class="text-unemphasized-2 mt-1 text-sm">
						At any tier, adding up every spell you've supported Mwmbl
					</p>
				</div>
			{/if}
			<div class="bg-card rounded-2xl border p-6">
				<h2 class="text-unemphasized-2 mb-2 text-lg font-medium">Total Results Indexed</h2>
				<p class="text-3xl font-bold">{data.totalIndexed.toLocaleString()}</p>
			</div>
			<div class="bg-card rounded-2xl border p-6">
				<h2 class="text-unemphasized-2 mb-2 text-lg font-medium">Indexed Today</h2>
				<p class="text-3xl font-bold">{data.myIndexedToday.toLocaleString()}</p>
			</div>
		</div>

		<div class="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
			<div class="bg-brand-gradient rounded-2xl p-[3px]">
				<div class="bg-card h-full rounded-[13px] p-6">
					<h2 class="text-unemphasized-2 mb-2 text-lg font-medium">Seed Searches</h2>
					<p class="text-3xl font-bold">{data.seedSearches.toLocaleString()}</p>
					<p class="text-unemphasized-2 mt-1 text-sm">
						Searches you made with <a href="/seed-search" class="underline">Seed Search</a> on, all time
					</p>
				</div>
			</div>
			<div class="bg-brand-gradient rounded-2xl p-[3px]">
				<div class="bg-card h-full rounded-[13px] p-6">
					<h2 class="text-unemphasized-2 mb-2 text-lg font-medium">Seed Pages</h2>
					<p class="text-3xl font-bold">{data.seedCrawlPagesIndexed.toLocaleString()}</p>
					<p class="text-unemphasized-2 mt-1 text-sm">
						New pages your Seed Searches added to the Mwmbl index, all time
					</p>
				</div>
			</div>
			<div class="bg-brand-gradient rounded-2xl p-[3px]">
				<div class="bg-card h-full rounded-[13px] p-6">
					<h2 class="text-unemphasized-2 mb-2 text-lg font-medium">New Sites Found</h2>
					<p class="text-3xl font-bold">{data.seedSitesDiscovered.toLocaleString()}</p>
					<p class="text-unemphasized-2 mt-1 text-sm">
						Sites your Seed Searches were the first to bring to Mwmbl, all time
					</p>
				</div>
			</div>
		</div>

		<div class="bg-card mt-8 rounded-2xl border p-6">
			<h2 class="text-unemphasized-2 mb-4 text-lg font-medium">
				Results Indexed Per Day (Last 30 Days)
			</h2>
			<div class="h-64 w-full" role="img" aria-label="Bar chart of results indexed per day">
				<canvas bind:this={canvas} class="h-full w-full"></canvas>
			</div>
			<table class="sr-only">
				<caption>Results indexed per day</caption>
				<thead>
					<tr>
						<th scope="col">Date</th>
						<th scope="col">Results indexed</th>
					</tr>
				</thead>
				<tbody>
					{#each data.chartLabels as label, i (label)}
						<tr>
							<td>{label}</td>
							<td>{data.chartData.indexed[i].toLocaleString()}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<div class="bg-card mt-8 rounded-2xl border p-6">
			<h2 class="text-unemphasized-2 mb-4 text-lg font-medium">Devices</h2>
			{#if data.devicesProblem}
				<Card.Root role="alert" class="p-4 outline-red-100 outline-solid dark:outline-red-900">
					{#if data.devicesProblem === 'unverified'}
						Devices need a verified email address. Verify yours above, then come back.
					{:else}
						Your devices could not be loaded. Try again shortly.
					{/if}
				</Card.Root>
			{:else if data.devices.length === 0}
				<p class="text-sm">No devices yet. A device appears once a crawler submits results.</p>
			{:else}
				<div class="overflow-x-auto">
					<table class="w-full min-w-[40rem] border-collapse text-left tabular-nums">
						<thead class="bg-muted">
							<tr>
								<th class="px-4 py-3">Device name</th>
								<th class="px-4 py-3">Version</th>
								<th class="px-4 py-3">Last seen</th>
								<th class="px-4 py-3 text-right">Last 24 hours</th>
								<th class="px-4 py-3 text-right">Results indexed</th>
							</tr>
						</thead>
						<tbody>
							{#each data.devices as device (device.id)}
								{@const activity = data.activityByDevice[device.id]}
								<tr class="border-b">
									<td class="px-4 py-3 break-all">
										<a href={`/account/devices/${device.id}`} class="text-accent-text underline">
											{deviceName(device)}
										</a>
									</td>
									<td class="px-4 py-3">{device.crawler_version ?? '–'}</td>
									<td class="px-4 py-3">{relativeTime(device.last_seen)}</td>
									<td class="px-4 py-3 text-right">
										{activity ? activity.results_last_24h.toLocaleString() : '–'}
									</td>
									<td class="px-4 py-3 text-right">
										{activity ? activity.results_total.toLocaleString() : '–'}
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				<p class="text-unemphasized-2 mt-2 text-xs">
					Counted from when this feature was added; earlier results are not included.
				</p>
			{/if}
		</div>
	</div>
</PageContainer>
