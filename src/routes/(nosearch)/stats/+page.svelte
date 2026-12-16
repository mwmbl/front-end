<script lang="ts">
	import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
	import * as Card from '@/components/ui/card';
	import { Button } from '@/components/ui/button';
	import PageContainer from '@/components/custom/layout/PageContainer.svelte';
	import PageHeader from '@/components/custom/layout/PageHeader.svelte';
	import PageSection from '@/components/custom/layout/PageSection.svelte';
	import StatGrid from '@/components/custom/layout/StatGrid.svelte';
	import Stat from '@/components/custom/layout/Stat.svelte';
	import { onThemeChange, themeColor } from '#lib/chart-theme.ts';
	import type { PageData } from './$types';
	import { onMount } from 'svelte';
	import { browser } from '$app/env';
	import type { Chart, TooltipItem } from 'chart.js';

	let { data }: { data: PageData } = $props();

	let activeTab = $state('charts');
	let showAllLeaderboard = $state(false);

	function formatNumber(num: number): string {
		if (num == null) return '0';
		return num.toString().replace(/\B(?<!\.\d*)(?=(\d{3})+(?!\d))/g, ',');
	}

	function dailyAverage(total: number): string {
		const days = data.chartData.labels.length;
		return days > 0 ? formatNumber(Math.round(total / days)) : '0';
	}

	// Average over days with activity only; days with no data are skipped
	function chartAverage(values: number[]): string {
		const active = values.filter((v) => v > 0);
		const total = active.reduce((sum, v) => sum + v, 0);
		return active.length > 0 ? formatNumber(Math.round(total / active.length)) : '0';
	}

	const metricNotes = [
		['Active Crawlers', 'Unique crawler users who submitted results on each day.'],

		['Results Indexed', 'Number of search results added to the index each day.'],

		['Users Registered', 'New user accounts registered each week (weeks start on Monday).'],

		['Top Contributors', 'All-time leaderboard of crawlers by total results submitted.'],

		['Dataset Queries', 'Autocomplete queries collected from the Firefox extension.'],

		['Dataset Results', 'Search results returned for dataset queries.'],

		['Index Growth', 'Pages, domains, and index entries in the search index over time.'],

		[
			'Seed Searches',
			"Searches made with Seed Search on, and the new pages and sites they brought in. Shown as all-time totals; we don't keep these per day."
		],
		['Timezone', 'All dates are in UTC.']
	] as const;

	function formatDate(dateStr: string) {
		const date = new Date(dateStr);
		return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
	}

	// Only ever destroyed; each chart has its own type parameters, so a bare Chart accepts none of them.
	type ChartInstance = Pick<Chart, 'destroy'>;

	// Chart instances
	let resultsIndexedChart: ChartInstance | null = null;
	let usersCrawledChart: ChartInstance | null = null;
	let topUsersChart: ChartInstance | null = null;
	let datasetQueriesChart: ChartInstance | null = null;
	let datasetResultsChart: ChartInstance | null = null;
	let indexGrowthCharts: ChartInstance[] = [];
	let registeredWeeklyChart: ChartInstance | null = null;

	// Canvas refs
	let resultsIndexedCanvas: HTMLCanvasElement;
	let usersCrawledCanvas: HTMLCanvasElement;
	let topUsersCanvas: HTMLCanvasElement;
	let datasetQueriesCanvas: HTMLCanvasElement;
	let datasetResultsCanvas: HTMLCanvasElement;
	let indexGrowthCanvases: HTMLCanvasElement[] = [];

	// The index is re-measured about weekly, so each point is one scan. Each metric gets its own
	// chart with a y-axis fitted to its range: on a shared axis the weekly change is invisible.
	const indexGrowthMetrics = [
		{ title: 'Pages in Index', values: 'urls', change: 'urlsChange', color: '--chart-1' },
		{ title: 'Domains in Index', values: 'domains', change: 'domainsChange', color: '--chart-3' },
		{ title: 'Index Entries', values: 'results', change: 'resultsChange', color: '--chart-5' }
	] as const;
	let registeredWeeklyCanvas: HTMLCanvasElement;

	let chartError: string | null = $state(null);
	let destroyed = false;

	// Chart.js takes its colours as options, so a theme change means rebuilding the charts.
	async function initCharts() {
		if (!browser) return;

		try {
			const ChartModule = await import('chart.js/auto');
			const Chart = ChartModule.default;
			// The import is async, so the page may be gone before it resolves.
			if (destroyed) return;
			destroyCharts();

			const textColor = themeColor('--unemphasized-2');
			const gridColor = themeColor('--border');
			// A line in a theme chart colour, filled faintly underneath.
			const line = (token: string) => ({
				borderColor: themeColor(token),
				backgroundColor: themeColor(token, 0.12),
				borderWidth: 2,
				fill: true,
				tension: 0.3
			});
			const bar = (token: string) => ({
				backgroundColor: themeColor(token, 0.8),
				borderColor: themeColor(token),
				borderWidth: 1
			});

			Chart.defaults.font.size = 12;
			Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
			Chart.defaults.color = textColor;

			const commonOptions = {
				responsive: true,
				maintainAspectRatio: false,
				plugins: {
					legend: {
						display: true,
						position: 'top' as const,
						labels: {
							color: textColor,
							font: { size: 11 }
						}
					},
					title: {
						display: true,
						font: { size: 14, weight: 'bold' as const },
						color: themeColor('--foreground')
					}
				},
				scales: {
					y: {
						beginAtZero: true,
						ticks: {
							color: textColor,
							callback: (value: string | number) => formatNumber(Number(value))
						},
						grid: { color: gridColor }
					},
					x: {
						ticks: {
							color: textColor,
							maxTicksLimit: 10,
							callback: (value: string | number, index: number) => {
								const labels = data.chartData.labels;
								if (labels && index < labels.length) {
									return formatDate(labels[index]);
								}
								return '';
							}
						},
						grid: { color: gridColor }
					}
				}
			};

			// Results Indexed Daily Chart
			if (resultsIndexedCanvas) {
				resultsIndexedChart = new Chart(resultsIndexedCanvas, {
					type: 'line',
					data: {
						labels: data.chartData.labels,
						datasets: [
							{
								label: 'Results Indexed',
								data: data.chartData.resultsIndexed,
								...line('--chart-2')
							}
						]
					},
					options: {
						...commonOptions,
						plugins: {
							...commonOptions.plugins,
							title: { ...commonOptions.plugins.title, text: 'Results Indexed by Day' }
						}
					}
				});
			}

			// Users Crawled Daily Chart
			if (usersCrawledCanvas) {
				usersCrawledChart = new Chart(usersCrawledCanvas, {
					type: 'line',
					data: {
						labels: data.chartData.labels,
						datasets: [
							{
								label: 'Active Crawlers',
								data: data.chartData.usersCrawled,
								...line('--chart-1')
							}
						]
					},
					options: {
						...commonOptions,
						plugins: {
							...commonOptions.plugins,
							title: { ...commonOptions.plugins.title, text: 'Active Crawlers by Day' }
						}
					}
				});
			}

			// Users Registered Weekly Chart
			if (registeredWeeklyCanvas) {
				registeredWeeklyChart = new Chart(registeredWeeklyCanvas, {
					type: 'bar',
					data: {
						labels: data.registeredWeekly.labels,
						datasets: [
							{
								label: 'Users Registered',
								data: data.registeredWeekly.data,
								...bar('--chart-3')
							}
						]
					},
					options: {
						...commonOptions,
						plugins: {
							...commonOptions.plugins,
							title: { ...commonOptions.plugins.title, text: 'Users Registered by Week' },
							tooltip: {
								callbacks: {
									title: (items: TooltipItem<'bar'>[]) =>
										`Week of ${formatDate(data.registeredWeekly.labels[items[0].dataIndex])}`
								}
							}
						},
						scales: {
							...commonOptions.scales,
							x: {
								...commonOptions.scales.x,
								ticks: {
									...commonOptions.scales.x.ticks,
									maxTicksLimit: 13,
									callback: (value: string | number, index: number) =>
										formatDate(data.registeredWeekly.labels[index])
								}
							}
						}
					}
				});
			}

			// Top Users Chart (Horizontal Bar)
			if (topUsersCanvas) {
				topUsersChart = new Chart(topUsersCanvas, {
					type: 'bar',
					data: {
						labels: data.topUsers.labels,
						datasets: [
							{
								label: 'Top Contributors',
								data: data.topUsers.data,
								...bar('--chart-4')
							}
						]
					},
					options: {
						...commonOptions,
						indexAxis: 'y',
						plugins: {
							...commonOptions.plugins,
							title: { ...commonOptions.plugins.title, text: 'Top Contributors (All Time)' }
						},
						scales: {
							x: {
								beginAtZero: true,
								ticks: {
									color: textColor,
									callback: (value: string | number) => formatNumber(Number(value))
								},
								grid: { color: gridColor }
							},
							y: {
								ticks: { color: textColor, font: { size: 11 }, autoSkip: false },
								grid: { color: gridColor }
							}
						}
					}
				});
			}

			// Dataset Queries Daily Chart
			if (datasetQueriesCanvas) {
				datasetQueriesChart = new Chart(datasetQueriesCanvas, {
					type: 'line',
					data: {
						labels: data.chartData.labels,
						datasets: [
							{
								label: 'Dataset Queries',
								data: data.chartData.datasetQueries,
								...line('--chart-5')
							}
						]
					},
					options: {
						...commonOptions,
						plugins: {
							...commonOptions.plugins,
							title: { ...commonOptions.plugins.title, text: 'Dataset Queries by Day' }
						}
					}
				});
			}

			// Dataset Results Daily Chart
			if (datasetResultsCanvas) {
				datasetResultsChart = new Chart(datasetResultsCanvas, {
					type: 'line',
					data: {
						labels: data.chartData.labels,
						datasets: [
							{
								label: 'Dataset Results',
								data: data.chartData.datasetResults,
								...line('--chart-2')
							}
						]
					},
					options: {
						...commonOptions,
						plugins: {
							...commonOptions.plugins,
							title: { ...commonOptions.plugins.title, text: 'Dataset Results by Day' }
						}
					}
				});
			}

			// Index Growth Charts: the size at each scan as a line, the change since the previous scan as bars
			const indexHistory = data.indexHistory;
			const formatScanDate = (index: number) => formatDate(indexHistory.labels[index]);
			indexGrowthMetrics.forEach((metric, i) => {
				const canvas = indexGrowthCanvases[i];
				if (!canvas) return;
				indexGrowthCharts[i] = new Chart(canvas, {
					data: {
						labels: indexHistory.labels,
						datasets: [
							{
								type: 'bar',
								label: 'Change since previous scan',
								data: indexHistory[metric.change],
								yAxisID: 'change',
								backgroundColor: themeColor(metric.color, 0.35),
								order: 2
							},
							{
								type: 'line',
								label: metric.title,
								data: indexHistory[metric.values],
								yAxisID: 'total',
								borderColor: themeColor(metric.color),
								backgroundColor: themeColor(metric.color, 0.12),
								borderWidth: 2,
								pointRadius: 4,
								tension: 0.2,
								order: 1
							}
						]
					},
					options: {
						...commonOptions,
						plugins: {
							...commonOptions.plugins,
							title: {
								...commonOptions.plugins.title,
								text: `${metric.title} (one point per scan, about weekly)`
							}
						},
						scales: {
							x: {
								ticks: {
									color: textColor,
									callback: (_value: string | number, index: number) => formatScanDate(index)
								},
								grid: { color: gridColor }
							},
							total: {
								type: 'linear' as const,
								position: 'left' as const,
								beginAtZero: false,
								title: { display: true, text: 'Total', color: textColor },
								ticks: {
									color: textColor,
									callback: (value: string | number) => formatNumber(Number(value))
								},
								grid: { color: gridColor }
							},
							change: {
								type: 'linear' as const,
								position: 'right' as const,
								title: { display: true, text: 'Change per scan', color: textColor },
								ticks: {
									color: textColor,
									callback: (value: string | number) => formatNumber(Number(value))
								},
								grid: { drawOnChartArea: false }
							}
						}
					}
				});
			});
		} catch (err) {
			console.error('Chart initialization failed:', err);
			chartError = err instanceof Error ? err.message : 'Unknown error';
		}
	}

	function destroyCharts() {
		[
			resultsIndexedChart,
			usersCrawledChart,
			registeredWeeklyChart,
			topUsersChart,
			datasetQueriesChart,
			datasetResultsChart,
			...indexGrowthCharts
		].forEach((chart) => {
			if (chart) chart.destroy();
		});
		resultsIndexedChart = usersCrawledChart = registeredWeeklyChart = null;
		topUsersChart = datasetQueriesChart = datasetResultsChart = null;
		indexGrowthCharts = [];
	}

	onMount(() => {
		initCharts();
		const stopWatching = onThemeChange(initCharts);
		return () => {
			destroyed = true;
			stopWatching();
			destroyCharts();
		};
	});
</script>

<svelte:head>
	<title>Statistics - Mwmbl</title>
</svelte:head>

<PageContainer>
	<PageHeader eyebrow="Open data" title="Statistics">
		How the Mwmbl search index, the volunteer crawler network and the search dataset are growing.
		All dates are in UTC.
	</PageHeader>

	<!-- The index, usable pages first: a page is stored once for every term it is indexed under, so the entries count is much larger than the number of pages -->
	<PageSection id="index" title="The index">
		<StatGrid class="lg:grid-cols-3">
			<Stat label="Pages in Index" value={formatNumber(data.latest.urlsInIndex)}>
				{#snippet note()}Unique, searchable pages{/snippet}
			</Stat>
			<Stat label="Domains in Index" value={formatNumber(data.latest.domainsInIndex)}>
				{#snippet note()}Unique domains{/snippet}
			</Stat>
			<Stat label="Index Entries" value={formatNumber(data.latest.resultsInIndex)}>
				{#snippet note()}Pages counted once per term they are indexed under{/snippet}
			</Stat>
		</StatGrid>
	</PageSection>

	<PageSection id="seed" title="Seed Search">
		{#snippet description()}All-time totals; we don't keep these per day.{/snippet}
		<StatGrid class="lg:grid-cols-3">
			<Stat label="Seed Searches" value={formatNumber(data.seed.searches)}>
				{#snippet note()}
					Searches made with <a
						href="/seed-search"
						class="text-foreground font-semibold underline underline-offset-4">Seed Search</a
					> on
				{/snippet}
			</Stat>
			<Stat label="Seed Pages" value={formatNumber(data.seed.pagesIndexed)}>
				{#snippet note()}New pages Seed Searches added to the index{/snippet}
			</Stat>
			<Stat label="New Sites Found" value={formatNumber(data.seed.sitesDiscovered)}>
				{#snippet note()}Sites Seed Searches were the first to bring to Mwmbl{/snippet}
			</Stat>
		</StatGrid>
	</PageSection>

	<PageSection id="activity" title="Last 30 days">
		<StatGrid class="lg:grid-cols-4">
			<Stat label="Active Crawlers" value={formatNumber(data.totals.usersCrawled)}>
				{#snippet note()}Today: {formatNumber(data.latest.usersCrawled)}{/snippet}
			</Stat>
			<Stat label="Results Indexed" value={formatNumber(data.totals.resultsIndexed)}>
				{#snippet note()}Today: {formatNumber(data.latest.resultsIndexed)}{/snippet}
			</Stat>
			<Stat label="Dataset Queries" value={formatNumber(data.totals.datasetQueries)}>
				{#snippet note()}Today: {formatNumber(data.latest.datasetQueries)}{/snippet}
			</Stat>
			<Stat label="Dataset Results" value={formatNumber(data.totals.datasetResults)}>
				{#snippet note()}Today: {formatNumber(data.latest.datasetResults)}{/snippet}
			</Stat>
		</StatGrid>
	</PageSection>

	<Tabs bind:value={activeTab} class="w-full gap-8">
		<TabsList class="grid w-full grid-cols-3 sm:w-md">
			<TabsTrigger value="charts">Charts</TabsTrigger>
			<TabsTrigger value="overview">Overview</TabsTrigger>
			<TabsTrigger value="leaderboard">Leaderboard</TabsTrigger>
		</TabsList>

		<TabsContent value="charts" class="flex flex-col gap-10">
			{#if chartError}
				<Card.Root class="p-4 outline-red-100 outline-solid dark:outline-red-900">
					Chart error: {chartError}
				</Card.Root>
			{/if}

			<PageSection id="crawler-activity" title="Crawler activity">
				<div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
					<Card.Root class="border p-4 sm:p-5">
						<div class="relative h-80 w-full">
							<canvas bind:this={resultsIndexedCanvas}></canvas>
						</div>
					</Card.Root>
					<Card.Root class="border p-4 sm:p-5">
						<div class="relative h-80 w-full">
							<canvas bind:this={usersCrawledCanvas}></canvas>
						</div>
					</Card.Root>
					<Card.Root class="border p-4 sm:p-5 lg:col-span-2">
						<div class="relative h-80 w-full">
							<canvas bind:this={registeredWeeklyCanvas}></canvas>
						</div>
					</Card.Root>
					<Card.Root class="border p-4 sm:p-5 lg:col-span-2">
						<div class="relative h-96 w-full">
							<canvas bind:this={topUsersCanvas}></canvas>
						</div>
					</Card.Root>
					<Card.Root class="border p-4 sm:p-5">
						<div class="relative h-80 w-full">
							<canvas bind:this={datasetQueriesCanvas}></canvas>
						</div>
					</Card.Root>
					<Card.Root class="border p-4 sm:p-5">
						<div class="relative h-80 w-full">
							<canvas bind:this={datasetResultsCanvas}></canvas>
						</div>
					</Card.Root>
				</div>
			</PageSection>

			<PageSection id="index-growth" title="Index growth">
				{#snippet description()}
					The index is re-measured about once a week. Lines show the size at each scan and bars the
					change since the previous one.
				{/snippet}
				{#if data.indexHistory.labels.length === 0}
					<Card.Root class="p-4">No completed index scans yet.</Card.Root>
				{:else}
					<div class="grid grid-cols-1 gap-4">
						{#each indexGrowthMetrics.keys() as i (i)}
							<Card.Root class="border p-4 sm:p-5">
								<div class="relative h-80 w-full">
									<canvas bind:this={indexGrowthCanvases[i]}></canvas>
								</div>
							</Card.Root>
						{/each}
					</div>
				{/if}
			</PageSection>
		</TabsContent>

		<TabsContent value="overview" class="flex flex-col gap-10">
			<PageSection id="crawler-network" title="Crawler network">
				{#snippet description()}Over the last 30 days.{/snippet}
				<StatGrid class="lg:grid-cols-4">
					<Stat label="Total Active Crawlers" value={formatNumber(data.totals.usersCrawled)}>
						{#snippet note()}Unique crawlers in 30 days{/snippet}
					</Stat>
					<Stat label="Total Results Indexed" value={formatNumber(data.totals.resultsIndexed)}>
						{#snippet note()}Results submitted by crawlers{/snippet}
					</Stat>
					<Stat label="Avg Crawlers/Day" value={chartAverage(data.chartData.usersCrawled)}>
						{#snippet note()}Average daily active crawlers{/snippet}
					</Stat>
					<Stat label="Avg Results/Day" value={dailyAverage(data.totals.resultsIndexed)}>
						{#snippet note()}Average daily results indexed{/snippet}
					</Stat>
				</StatGrid>
			</PageSection>

			<PageSection id="dataset" title="Dataset">
				{#snippet description()}Over the last 30 days.{/snippet}
				<StatGrid class="lg:grid-cols-3">
					<Stat label="Dataset Queries" value={formatNumber(data.totals.datasetQueries)}>
						{#snippet note()}Autocomplete queries collected{/snippet}
					</Stat>
					<Stat label="Dataset Results" value={formatNumber(data.totals.datasetResults)}>
						{#snippet note()}Search results from datasets{/snippet}
					</Stat>
					<Stat
						label="Success Rate"
						value={data.totals.datasetQueries > 0
							? ((data.totals.datasetResults / data.totals.datasetQueries) * 100).toFixed(1) + '%'
							: '0%'}
					>
						{#snippet note()}Dataset results / queries{/snippet}
					</Stat>
				</StatGrid>
			</PageSection>

			<PageSection id="about" title="About these metrics">
				<dl class="text-unemphasized-2 grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-2">
					{#each metricNotes as [term, definition] (term)}
						<div>
							<dt class="text-foreground inline font-semibold">{term}:</dt>
							<dd class="inline">{definition}</dd>
						</div>
					{/each}
				</dl>
			</PageSection>
		</TabsContent>

		<TabsContent value="leaderboard">
			<PageSection id="top-contributors" title="Top contributors">
				{#snippet actions()}
					<div class="flex gap-1" role="group" aria-label="Period">
						<Button
							size="sm"
							variant={showAllLeaderboard ? 'ghost' : 'secondary'}
							aria-pressed={!showAllLeaderboard}
							onclick={() => (showAllLeaderboard = false)}>Yesterday</Button
						>
						<Button
							size="sm"
							variant={showAllLeaderboard ? 'secondary' : 'ghost'}
							aria-pressed={showAllLeaderboard}
							onclick={() => (showAllLeaderboard = true)}>All Time</Button
						>
					</div>
				{/snippet}
				{#if showAllLeaderboard}
					{@render leaderboard(
						data.allTimeLeaderboard,
						'Total Indexed Results',
						'No data available for all time.'
					)}
				{:else}
					{@render leaderboard(
						data.yesterdayLeaderboard,
						'Indexed Results',
						'No data available for yesterday.'
					)}
				{/if}
			</PageSection>
		</TabsContent>
	</Tabs>
</PageContainer>

{#snippet leaderboard(
	rows: { username: string; score: number }[],
	scoreHeading: string,
	empty: string
)}
	{#if rows.length === 0}
		<Card.Root class="p-4">{empty}</Card.Root>
	{:else}
		<div class="bg-card relative overflow-x-auto rounded-xl border">
			<table class="w-full border-collapse tabular-nums">
				<thead>
					<tr class="text-unemphasized-2 text-left text-sm">
						<th scope="col" class="w-20 border-b px-5 py-3.5 font-semibold">Rank</th>
						<th scope="col" class="border-b px-5 py-3.5 font-semibold">Username</th>
						<th scope="col" class="border-b px-5 py-3.5 text-right font-semibold">{scoreHeading}</th
						>
					</tr>
				</thead>
				<tbody>
					{#each rows as user, i (i)}
						<tr class="[&:last-child>td]:border-b-0">
							<td class="text-unemphasized-2 border-b px-5 py-3.5">{i + 1}</td>
							<td class="border-b px-5 py-3.5 font-semibold break-all">{user.username}</td>
							<td class="border-b px-5 py-3.5 text-right">{formatNumber(user.score)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
{/snippet}
