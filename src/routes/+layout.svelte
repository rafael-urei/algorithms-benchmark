<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import MoonIcon from '@lucide/svelte/icons/moon';
	import SunIcon from '@lucide/svelte/icons/sun';
	import { Button } from '#lib/components/ui/button/index.js';
	import { app } from '#lib/storage/app.svelte.js';

	let { children }: LayoutProps = $props();

	let systemDark = $state(false);
	const dark = $derived(app.settings.theme === 'dark' || (app.settings.theme === 'system' && systemDark));

	onMount(() => {
		app.init();
		const media = window.matchMedia('(prefers-color-scheme: dark)');
		systemDark = media.matches;
		const onChange = () => (systemDark = media.matches);
		media.addEventListener('change', onChange);
		const tick = setInterval(() => (app.now = Date.now()), 60_000);
		return () => {
			media.removeEventListener('change', onChange);
			clearInterval(tick);
		};
	});

	$effect(() => {
		document.documentElement.classList.toggle('dark', dark);
	});

	const due = $derived(app.dueCards.length);
	const links = [
		{ href: '/', label: 'Algorithms' },
		{ href: '/review', label: 'Review' },
		{ href: '/settings', label: 'Settings' }
	];
	const isActive = (href: string) => (href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href));
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Algorithm Drills</title>
</svelte:head>

<div class="min-h-dvh">
	<header class="border-b">
		<nav class="mx-auto flex h-14 max-w-4xl items-center gap-1 px-4">
			<a href="/" class="mr-auto flex items-center gap-2 font-semibold tracking-tight">
				<span class="grid size-7 place-items-center rounded-md bg-primary font-mono text-xs text-primary-foreground">O(1)</span>
				<span class="hidden sm:inline">Algorithm Drills</span>
			</a>
			{#each links as link (link.href)}
				<Button href={link.href} variant={isActive(link.href) ? 'secondary' : 'ghost'} size="sm">
					{link.label}
					{#if link.href === '/review' && due > 0}
						<span class="rounded-full bg-primary px-1.5 text-[11px] leading-4 text-primary-foreground">{due}</span>
					{/if}
				</Button>
			{/each}
			<Button
				variant="ghost"
				size="icon-sm"
				aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
				onclick={() => app.updateSettings({ theme: dark ? 'light' : 'dark' })}
			>
				{#if dark}<SunIcon />{:else}<MoonIcon />{/if}
			</Button>
		</nav>
	</header>

	<main class="mx-auto max-w-4xl px-4 py-8">
		{#if app.ready}
			{@render children()}
		{:else}
			<p class="py-20 text-center text-sm text-muted-foreground">Loading your progress…</p>
		{/if}
	</main>
</div>
