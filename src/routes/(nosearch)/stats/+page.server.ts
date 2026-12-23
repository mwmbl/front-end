import { API_BASE } from '#lib/api.ts';
import { accessFromStatus, type CrawlerVersionSpread } from '#lib/crawler-versions.ts';
import type { PageServerLoad } from './$types';

function indexChanges(values: number[]): (number | null)[] {
	return values.map((value, i) => (i === 0 ? null : value - values[i - 1]));
}

export const load: PageServerLoad = async ({ fetch }) => {
	// Fetch comprehensive stats from the API
	let stats: {
		users_crawled_daily: Record<string, number>;
		users_crawled_30d?: number;
		results_indexed_daily: Record<string, number>;
		top_user_results: Array<[string, number]>;
		urls_in_index_daily: Record<string, number>;
		domains_in_index_daily: Record<string, number>;
		results_in_index_daily: Record<string, number>;
		dataset_queries_daily: Record<string, number>;
		dataset_results_daily: Record<string, number>;
		users_registered_weekly: Record<string, number>;
		seed_searches_total: number;
		seed_pages_indexed_total: number;
		seed_sites_discovered_total: number;
		index_history: Array<{ date: string; urls: number; domains: number; results: number }>;
	} = {
		users_crawled_daily: {},
		results_indexed_daily: {},
		top_user_results: [],
		urls_in_index_daily: {},
		domains_in_index_daily: {},
		results_in_index_daily: {},
		dataset_queries_daily: {},
		dataset_results_daily: {},
		users_registered_weekly: {},
		seed_searches_total: 0,
		seed_pages_indexed_total: 0,
		seed_sites_discovered_total: 0,
		index_history: []
	};

	try {
		const statsRes = await fetch(`${API_BASE}/api/v1/crawler/stats`);
		if (statsRes.ok) {
			// Over the defaults, so a backend that predates a field still renders the page.
			stats = { ...stats, ...(await statsRes.json()) };
		} else {
			console.error(`Failed to fetch stats: ${statsRes.status}`);
		}
	} catch (err) {
		console.error('Error fetching stats:', err);
	}

	// Fetch leaderboard data for yesterday and all-time
	let yesterdayLeaderboard: Array<{ username: string; score: number }> = [];
	let allTimeLeaderboard: Array<{ username: string; score: number }> = [];

	try {
		const yesterdayRes = await fetch(`${API_BASE}/api/v1/leaderboard/yesterday/`);
		if (yesterdayRes.ok) {
			const data = await yesterdayRes.json();
			yesterdayLeaderboard = data.map(([username, score]: [string, number]) => ({
				username,
				score
			}));
		}
	} catch (err) {
		console.error('Error fetching yesterday leaderboard:', err);
	}

	try {
		const allTimeRes = await fetch(`${API_BASE}/api/v1/leaderboard/all/`);
		if (allTimeRes.ok) {
			const data = await allTimeRes.json();
			allTimeLeaderboard = data.map(([username, score]: [string, number]) => ({ username, score }));
		}
	} catch (err) {
		console.error('Error fetching all-time leaderboard:', err);
	}

	// Fetch the spread of crawler versions seen in the last seven days.
	let crawlerVersions:
		| { access: 'ok'; spread: CrawlerVersionSpread }
		| { access: 'denied' | 'error' };
	try {
		const versionsRes = await fetch(`${API_BASE}/api/v1/platform/crawler-versions`);
		const access = accessFromStatus(versionsRes.status);
		crawlerVersions = access === 'ok' ? { access, spread: await versionsRes.json() } : { access };
	} catch (err) {
		console.error('Error fetching crawler versions:', err);
		crawlerVersions = { access: 'error' };
	}

	// Prepare chart data for the last 30 days
	const labels = [];
	const usersCrawledData = [];
	const resultsIndexedData = [];
	const datasetQueriesData = [];
	const datasetResultsData = [];

	const today = new Date();
	for (let i = 29; i >= 0; i--) {
		const date = new Date(today);
		date.setDate(today.getDate() - i);
		const dateStr = date.toISOString().split('T')[0]; // YYYY-MM-DD
		labels.push(dateStr);
		usersCrawledData.push(stats.users_crawled_daily[dateStr] || 0);
		resultsIndexedData.push(stats.results_indexed_daily[dateStr] || 0);
		datasetQueriesData.push(stats.dataset_queries_daily[dateStr] || 0);
		datasetResultsData.push(stats.dataset_results_daily[dateStr] || 0);
	}

	// Weekly registrations, keyed by week start date; fill in any missing weeks with zero
	const registeredWeeks = Object.keys(stats.users_registered_weekly ?? {}).sort();
	const registeredWeeklyLabels: string[] = [];
	const registeredWeeklyData: number[] = [];
	if (registeredWeeks.length > 0) {
		const end = new Date(registeredWeeks[registeredWeeks.length - 1]);
		for (
			let date = new Date(registeredWeeks[0]);
			date <= end;
			date.setUTCDate(date.getUTCDate() + 7)
		) {
			const dateStr = date.toISOString().split('T')[0];
			registeredWeeklyLabels.push(dateStr);
			registeredWeeklyData.push(stats.users_registered_weekly[dateStr] || 0);
		}
	}

	// Calculate totals
	// Use the new users_crawled_30d field from the API which gives unique crawlers over 30 days
	// (not the sum of daily active crawlers which double-counts users active on multiple days)
	const totalUsersCrawled =
		stats.users_crawled_30d ??
		Object.values(stats.users_crawled_daily).reduce((sum, v) => sum + v, 0);
	const totalResultsIndexed = Object.values(stats.results_indexed_daily).reduce(
		(sum, v) => sum + v,
		0
	);
	// The index counts are snapshots of one size carried across the days, so summing them
	// would multiply the index by ~30; only the latest value means anything.
	const totalDatasetQueries = Object.values(stats.dataset_queries_daily).reduce(
		(sum, v) => sum + v,
		0
	);
	const totalDatasetResults = Object.values(stats.dataset_results_daily).reduce(
		(sum, v) => sum + v,
		0
	);

	// Get latest values
	const latestDate = labels[labels.length - 1];
	const latestUsersCrawled = stats.users_crawled_daily[latestDate] || 0;
	const latestResultsIndexed = stats.results_indexed_daily[latestDate] || 0;
	const latestUrlsInIndex = stats.urls_in_index_daily[latestDate] || 0;
	const latestDomainsInIndex = stats.domains_in_index_daily[latestDate] || 0;
	const latestResultsInIndex = stats.results_in_index_daily[latestDate] || 0;
	const latestDatasetQueries = stats.dataset_queries_daily[latestDate] || 0;
	const latestDatasetResults = stats.dataset_results_daily[latestDate] || 0;

	// Top users data for horizontal bar chart: the ten highest all-time users.
	// The full leaderboard is shown in a table elsewhere.
	const topContributors = allTimeLeaderboard.slice(0, 10);
	const topUsersLabels = topContributors.map((u) => u.username);
	const topUsersData = topContributors.map((u) => u.score);

	return {
		topUsers: {
			labels: topUsersLabels,
			data: topUsersData
		},
		stats,
		yesterdayLeaderboard,
		allTimeLeaderboard,
		crawlerVersions,
		chartData: {
			labels,
			usersCrawled: usersCrawledData,
			resultsIndexed: resultsIndexedData,
			datasetQueries: datasetQueriesData,
			datasetResults: datasetResultsData
		},
		indexHistory: {
			labels: stats.index_history.map((m) => m.date),
			urls: stats.index_history.map((m) => m.urls),
			domains: stats.index_history.map((m) => m.domains),
			results: stats.index_history.map((m) => m.results),
			// Change since the previous scan; the first scan has nothing to compare with.
			urlsChange: indexChanges(stats.index_history.map((m) => m.urls)),
			domainsChange: indexChanges(stats.index_history.map((m) => m.domains)),
			resultsChange: indexChanges(stats.index_history.map((m) => m.results))
		},
		seed: {
			searches: stats.seed_searches_total,
			pagesIndexed: stats.seed_pages_indexed_total,
			sitesDiscovered: stats.seed_sites_discovered_total
		},
		registeredWeekly: {
			labels: registeredWeeklyLabels,
			data: registeredWeeklyData
		},
		totals: {
			usersCrawled: totalUsersCrawled,
			resultsIndexed: totalResultsIndexed,
			datasetQueries: totalDatasetQueries,
			datasetResults: totalDatasetResults
		},
		latest: {
			usersCrawled: latestUsersCrawled,
			resultsIndexed: latestResultsIndexed,
			urlsInIndex: latestUrlsInIndex,
			domainsInIndex: latestDomainsInIndex,
			resultsInIndex: latestResultsInIndex,
			datasetQueries: latestDatasetQueries,
			datasetResults: latestDatasetResults
		}
	};
};
