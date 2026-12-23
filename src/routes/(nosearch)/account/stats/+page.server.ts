import { API_BASE } from '#lib/api.ts';
import { decodeJwtPayload } from '#lib/server/auth-tokens.ts';
import { loadProblem, type Device, type DeviceActivity, type LoadProblem } from '#lib/devices.ts';
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies, locals }) => {
	// Check if user is logged in
	if (locals.loginStatus !== 'assumeLoggedIn') {
		// Redirect to login page
		throw redirect(302, '/account');
	}

	const accessToken = cookies.get('accessToken');
	if (!accessToken) {
		throw new Error('No access token');
	}

	// The login flow stores the plaintext username in a cookie; prefer it over
	// decoding the JWT, which may not carry a username claim.
	let username = cookies.get('username') || 'User';
	if (username === 'User') {
		const payload = decodeJwtPayload(accessToken);
		const claim = payload?.username || payload?.email || payload?.sub;
		username = typeof claim === 'string' && claim ? claim : 'User';
	}

	// Fetch the logged-in user's per-user contribution stats.
	let userStats: {
		username: string;
		results_indexed_today: number;
		results_indexed_daily: Record<string, number>;
		seed_search_pages_indexed?: number;
		seed_searches?: number;
		seed_sites_discovered?: number;
	} = {
		username,
		results_indexed_today: 0,
		results_indexed_daily: {},
		seed_search_pages_indexed: 0,
		seed_searches: 0,
		seed_sites_discovered: 0
	};
	try {
		const statsRes = await fetch(`${API_BASE}/api/v1/platform/user/stats`, {
			headers: {
				Authorization: `Bearer ${accessToken}`
			}
		});
		if (statsRes.ok) {
			userStats = await statsRes.json();
		} else {
			console.error(`Failed to fetch user stats: ${statsRes.status}`);
		}
	} catch (err) {
		console.error('Error fetching user stats:', err);
	}

	// Fetch the user profile for date_joined
	let dateJoined: string = '';
	try {
		const profileRes = await fetch(`${API_BASE}/api/v1/platform/user`, {
			headers: {
				Authorization: `Bearer ${accessToken}`
			}
		});
		if (profileRes.ok) {
			const profile = await profileRes.json();
			dateJoined = profile.date_joined || null;
		}
	} catch (err) {
		console.error('Error fetching user profile:', err);
	}

	// Months the user has paid for a membership at any tier, or null if that couldn't be fetched.
	let supporterMonths: number | null = null;
	try {
		const supporterRes = await fetch(`${API_BASE}/api/v1/platform/membership/supporter-history`, {
			headers: {
				Authorization: `Bearer ${accessToken}`
			}
		});
		if (supporterRes.ok) {
			supporterMonths = (await supporterRes.json()).months;
		} else {
			console.error(`Failed to fetch supporter history: ${supporterRes.status}`);
		}
	} catch (err) {
		console.error('Error fetching supporter history:', err);
	}

	// Fetch the user's devices and their activity, shown in the Devices section below.
	const headers = { Authorization: 'Bearer ' + accessToken };
	const [devicesRes, activityRes] = await Promise.all([
		fetch(`${API_BASE}/api/v1/platform/devices/`, { headers }),
		fetch(`${API_BASE}/api/v1/platform/devices/activity/`, { headers })
	]);

	const devices: Device[] = devicesRes.ok ? await devicesRes.json() : [];
	// Counts are a bonus: without them the table still lists the devices.
	const activity: DeviceActivity[] = activityRes.ok ? await activityRes.json() : [];
	const devicesProblem: LoadProblem | null = devicesRes.ok ? null : loadProblem(devicesRes.status);

	const indexDaily = userStats.results_indexed_daily || {};
	const totalIndexed = Object.values(indexDaily).reduce((sum, v) => sum + v, 0);

	// Prepare data for the bar chart (last 30 days).
	const labels = [];
	const indexedData = [];
	const today = new Date();
	for (let i = 29; i >= 0; i--) {
		const date = new Date(today);
		date.setDate(today.getDate() - i);
		const dateStr = date.toISOString().split('T')[0]; // YYYY-MM-DD
		labels.push(dateStr);
		indexedData.push(indexDaily[dateStr] || 0);
	}

	return {
		username: userStats.username || username,
		myIndexedToday: userStats.results_indexed_today,
		totalIndexed,
		seedCrawlPagesIndexed: userStats.seed_search_pages_indexed ?? 0,
		seedSearches: userStats.seed_searches ?? 0,
		seedSitesDiscovered: userStats.seed_sites_discovered ?? 0,
		chartLabels: labels,
		chartData: {
			indexed: indexedData
		},
		dateJoined,
		supporterMonths,
		devices: devices.sort((a, b) => Date.parse(b.last_seen) - Date.parse(a.last_seen)),
		activityByDevice: Object.fromEntries(activity.map((a) => [a.device_id, a])),
		devicesProblem
	};
};
