<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { describeMonths, wholeMonthsBetween } from '#lib/member-duration.ts';
	import { onThemeChange, themeColor } from '#lib/chart-theme.ts';
	import PageContainer from '@/components/custom/layout/PageContainer.svelte';
	import PageHeader from '@/components/custom/layout/PageHeader.svelte';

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
	</div>
</PageContainer>
