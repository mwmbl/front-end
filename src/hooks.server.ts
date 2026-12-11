import type { Handle } from '@sveltejs/kit/hooks';
import { API_BASE } from '#lib/api.ts';
import { clearAuthCookies, isPersistentLogin, setAuthCookies } from '#lib/server/auth-cookies.ts';
import { isExpired, refreshTokens } from '#lib/server/auth-tokens.ts';

const MWMBL_API_BASE_URL = API_BASE;
const PROXY_PATH = '/api';

export const handle: Handle = async ({ event, resolve }) => {
	const accessToken = event.cookies.get('accessToken');
	const refreshToken = event.cookies.get('refreshToken');

	if (accessToken && !isExpired(accessToken)) {
		event.locals.loginStatus = 'assumeLoggedIn';
	} else if (refreshToken) {
		// Access token is missing or expired, let's do a refresh
		const result = await refreshTokens(refreshToken);
		if (result.status === 'ok') {
			setAuthCookies(event.cookies, result, isPersistentLogin(event.cookies));
			event.locals.loginStatus = 'assumeLoggedIn';
		} else {
			event.locals.loginStatus = 'assumeLoggedOut';
			// Only a rejected refresh token ends the login. After a temporary failure,
			// keep the cookies so the next request can try again.
			if (result.status === 'invalid') {
				clearAuthCookies(event.cookies);
			}
		}
	} else {
		event.locals.loginStatus = 'assumeLoggedOut';
		// A request with no auth cookies has nothing to clear, and says nothing about whether
		// the user is logged in: SameSite keeps the cookies off some requests from other sites,
		// and they were Strict, so off every link to Mwmbl. Clearing them here deleted the
		// cookies of users who were logged in, logging out every tab.
		if (accessToken) {
			clearAuthCookies(event.cookies);
		}
	}

	// intercept requests to `/api/` and handle them with `handleApiProxy`
	if (event.url.pathname.startsWith(PROXY_PATH)) {
		return await handleApiProxy({ event, resolve });
	}

	return await resolve(event);
};

// Proxies request through SvelteKit server to Mwmbl API, with authentication
// Adapted from https://sami.website/blog/sveltekit-api-reverse-proxy
const handleApiProxy: Handle = async ({ event }) => {
	// build the new URL path with your API base URL, the path, and the query string
	const urlPath = `${MWMBL_API_BASE_URL}${event.url.pathname}${event.url.search}`;
	const apiURL = new URL(urlPath);

	// Not for a request from another site. The auth cookies are SameSite=Lax, so a top-level
	// GET navigation from elsewhere carries them, and some API GETs spend the user's quota -
	// combined-search with crawl=true starts a crawl. The browser's own requests are same-origin.
	if (event.request.headers.get('sec-fetch-site') !== 'cross-site') {
		event.request.headers.set('Authorization', `Bearer ${event.cookies.get('accessToken')}`);
	}

	// The incoming Host is mwmbl.org. Bun's fetch sends a Host header it is given (Node's
	// drops it), and mwmbl.org and api.mwmbl.org share an nginx, so forwarding it routes the
	// request back to this app, which proxies it again, in a loop.
	const upstreamHeaders = new Headers(event.request.headers);
	upstreamHeaders.delete('host');

	const apiResponse = await fetch(apiURL.toString(), {
		// propagate the request method and body
		body: event.request.body,
		method: event.request.method,
		headers: upstreamHeaders,
		// @ts-expect-error this is a real property, and without it requests with bodies do not work
		duplex: 'half'
	}).catch((err) => {
		console.log('Could not proxy API request: ', err);
		throw err;
	});

	// fetch has already decompressed the body, so these headers no longer describe it.
	// Passing them on tells the client the plain body is gzipped.
	const headers = new Headers(apiResponse.headers);
	headers.delete('content-encoding');
	headers.delete('content-length');

	return new Response(apiResponse.body, {
		status: apiResponse.status,
		statusText: apiResponse.statusText,
		headers
	});
};
