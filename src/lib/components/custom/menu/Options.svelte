<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { Switch } from '#lib/components/ui/switch/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import { Skeleton } from '@/components/ui/skeleton';
	import { localStorageOptions } from '@/localStorageOptions.svelte';
	import { Button } from '@/components/ui/button';

	import { toggleMode } from 'mode-watcher';
	import PhSunFill from '~icons/ph/sun-fill';
	import PhMoonFill from '~icons/ph/moon-fill';

	let { loginStatus }: { loginStatus?: string } = $props();

	let { options } = localStorageOptions;
	$effect(() => {
		// ensure setter is run and data is persisted in localStorage
		localStorageOptions.options = options;
	});

	let loaded = $state(false);
	$effect(() => {
		loaded = true;
	});

	const loggedIn = $derived(loginStatus === 'assumeLoggedIn');
	const loginHref = $derived(
		`/account?next=${encodeURIComponent(page.url.pathname + page.url.search)}`
	);

	function onShowVotingInterfaceChange(value: boolean) {
		// Logged-out users are sent to log in instead of seeing the voting interface.
		if (value && !loggedIn) {
			goto(loginHref);
			return;
		}
		options.showVotingInterface = value;
	}
</script>

<div class="flex flex-col gap-3">
	<div class="flex w-full max-w-2xl flex-row items-center justify-start gap-3">
		<Button
			onclick={toggleMode}
			variant="secondary"
			class="relative"
			id="dark-toggle"
			title="Toggle theme"
			aria-label="Toggle theme"
		>
			<PhSunFill
				class="absolute top-[0.66rem] left-3.5 h-[1.2rem] w-[1.2rem] scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90"
			/>
			<PhMoonFill
				class="absolute top-[0.66rem] left-3.5 h-[1.2rem] w-[1.2rem] scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0"
			/>
			<span class="ml-6 hidden dark:inline">Dark</span>
			<span class="ml-6 inline dark:hidden">Light</span>
		</Button>
		<Label for="dark-toggle">Switch theme</Label>
	</div>
	<div class="flex w-full max-w-2xl flex-row items-center justify-start gap-3">
		{#if !loaded}
			<Skeleton class="bg-input h-[24px] w-[44px] rounded-full" />
		{:else}
			<Switch id="newtab-switch" class="switch-fade" bind:checked={options.openInNewTab} />
		{/if}
		<Label for="newtab-switch">Open results in new tab</Label>
	</div>
	<div class="flex w-full max-w-2xl flex-row items-center justify-start gap-3">
		{#if !loaded}
			<Skeleton class="bg-input h-[24px] w-[44px] rounded-full" />
		{:else}
			<Switch
				id="show-voting-switch"
				class="switch-fade"
				checked={options.showVotingInterface}
				onCheckedChange={onShowVotingInterfaceChange}
			/>
		{/if}
		<Label for="show-voting-switch">Show voting interface</Label>
	</div>
</div>

<style>
	@keyframes switch-fade {
		0% {
			opacity: 0;
		}
		100% {
			opacity: 1;
		}
	}
	:global(.switch-fade) {
		animation: switch-fade 0.2s ease-in-out;
	}
</style>
