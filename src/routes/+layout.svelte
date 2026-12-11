<script>
	import '../app.css';
	import '@fontsource/hind-vadodara/300.css';
	import '@fontsource/hind-vadodara/400.css';
	import '@fontsource/hind-vadodara/500.css';
	import '@fontsource/hind-vadodara/600.css';
	import '@fontsource/hind-vadodara/700.css';
	import '@fontsource-variable/nunito';

	import { ModeWatcher } from 'mode-watcher';

	import { navigating } from '$app/state';
	import VolunteerThankYou from '#lib/components/custom/notifications/VolunteerThankYou.svelte';

	let { data, children } = $props();
</script>

<svelte:head>
	<title>Mwmbl Search Engine</title>
	<meta property="og:title" content="The truly open-source search engine" />
	<meta property="og:site_name" content="Mwmbl Search Engine" />
	<meta property="og:type" content="website" />

	<meta property="og:url" content="https://mwmbl.org" />
	<link rel="canonical" href="https://mwmbl.org" />
	<meta property="og:locale" content="en_UK" />

	<meta property="og:image" content="https://mwmbl.org/logo.png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:type" content="image/png" />

	<meta
		name="description"
		content="Search the web on your terms. Mwmbl is an independent, open-source, non-profit search engine built for everyone. No ads, no tracking."
	/>
	<meta
		property="og:description"
		content="Search the web on your terms. Mwmbl is an independent, open-source, non-profit search engine built for everyone. No ads, no tracking."
	/>
	<meta property="og:determiner" content="the" />

	<!-- Twitter-specific -->
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="Mwmbl – Independent Web Search" />
	<meta
		name="twitter:description"
		content="An open-source, non-profit search engine. No ads, no tracking, no profit."
	/>
</svelte:head>

<ModeWatcher />
<div class="flex min-h-screen flex-col overflow-x-hidden">
	{#if navigating?.to !== null}
		<div class="loading-animation absolute top-0 right-0 left-0 h-2 w-[200vw] opacity-50"></div>
		<div
			class="loading-animation div-2 animation-delay-50 absolute top-0 right-0 left-0 h-2 w-[200vw] opacity-50"
		></div>
	{/if}
	{@render children()}
</div>
{#if data.loginStatus === 'assumeLoggedIn'}
	<VolunteerThankYou />
{/if}

<style>
	@keyframes loading {
		0% {
			transform: translateX(100%);
		}
		100% {
			transform: translateX(-100%);
		}
	}
	.loading-animation {
		animation: loading 4s linear infinite;
		background-image: linear-gradient(
			in oklab 130deg,
			hsla(0, 0%, 100%, 0%),
			hsl(48, 100%, 61%),
			hsl(283, 100%, 77%),
			hsl(206, 100%, 73%),
			hsla(0, 0%, 100%, 0%)
		);
	}
	.loading-animation.div-2 {
		animation-delay: 2s;
	}
</style>
