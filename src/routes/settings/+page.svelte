<script lang="ts">
	import { app } from '#lib/storage/app.svelte.js';
	import { clearAll, exportAll, importAll, type Backup, type RunnerKind, type Theme } from '#lib/storage/db.js';
	import LanguageSelect from '#lib/components/LanguageSelect.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';

	let pistonUrl = $state(app.settings.pistonUrl);
	let pistonStatus = $state('');
	let dataStatus = $state('');
	let fileInput: HTMLInputElement;

	const themes: { value: Theme; label: string }[] = [
		{ value: 'system', label: 'System' },
		{ value: 'light', label: 'Light' },
		{ value: 'dark', label: 'Dark' }
	];
	const runners: { value: RunnerKind; label: string }[] = [
		{ value: 'wandbox', label: 'Wandbox (public)' },
		{ value: 'piston', label: 'Piston (self-hosted)' }
	];

	async function savePiston() {
		const url = pistonUrl.trim().replace(/\/+$/, '');
		try {
			new URL(url);
		} catch {
			pistonStatus = 'That is not a valid URL.';
			return;
		}
		await app.updateSettings({ pistonUrl: url });
		pistonStatus = 'Checking…';
		try {
			const res = await fetch(`${url}/api/v2/runtimes`);
			const runtimes: { language: string }[] = await res.json();
			const names = new Set(runtimes.map((r) => r.language));
			const missing = ['c', 'c++', 'java', 'go', 'rust'].filter((l) => !names.has(l));
			pistonStatus = missing.length
				? `Connected, but these runtimes are not installed: ${missing.join(', ')}.`
				: 'Connected. C, C++, Java, Go and Rust are installed.';
		} catch (e) {
			pistonStatus = `Could not reach ${url} (${e instanceof Error ? e.message : e}).`;
		}
	}

	async function download() {
		const backup = await exportAll();
		const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
		const a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = `algorithm-drills-${new Date().toISOString().slice(0, 10)}.json`;
		a.click();
		URL.revokeObjectURL(a.href);
		dataStatus = 'Backup downloaded.';
	}

	async function upload(e: Event) {
		const file = (e.currentTarget as HTMLInputElement).files?.[0];
		if (!file) return;
		try {
			const backup = JSON.parse(await file.text()) as Backup;
			if (!confirm('Replace everything in this browser with the backup?')) return;
			await importAll(backup);
			await app.reload();
			pistonUrl = app.settings.pistonUrl;
			dataStatus = `Restored backup from ${backup.exportedAt.slice(0, 10)}.`;
		} catch (err) {
			dataStatus = err instanceof Error ? err.message : 'Could not read that file.';
		} finally {
			fileInput.value = '';
		}
	}

	async function wipe() {
		if (!confirm('Delete all drafts, solutions, flashcard progress and settings from this browser? This cannot be undone.')) return;
		await clearAll();
		await app.reload();
		pistonUrl = app.settings.pistonUrl;
		dataStatus = 'Everything was deleted.';
	}
</script>

<svelte:head><title>Settings · Algorithm Drills</title></svelte:head>

{#snippet segmented<T extends string | number>(options: { value: T; label: string }[], current: T, pick: (v: T) => void, label: string)}
	<div class="inline-flex rounded-lg border p-0.5" role="radiogroup" aria-label={label}>
		{#each options as option (option.value)}
			<button
				role="radio"
				aria-checked={current === option.value}
				class="rounded-md px-3 py-1 text-sm transition-colors {current === option.value
					? 'bg-secondary font-medium'
					: 'text-muted-foreground hover:text-foreground'}"
				onclick={() => pick(option.value)}>{option.label}</button
			>
		{/each}
	</div>
{/snippet}

<div class="mx-auto max-w-2xl space-y-8">
	<h1 class="text-2xl font-semibold tracking-tight">Settings</h1>

	<section class="space-y-4">
		<h2 class="font-medium">Editor</h2>
		<div class="flex items-center justify-between gap-4">
			<span class="text-sm">Default language</span>
			<LanguageSelect value={app.settings.language} onchange={(language) => app.updateSettings({ language })} />
		</div>
		<div class="flex items-center justify-between gap-4">
			<label for="font-size" class="text-sm">Font size <span class="text-muted-foreground">({app.settings.fontSize}px)</span></label>
			<input
				id="font-size"
				type="range"
				min="12"
				max="20"
				value={app.settings.fontSize}
				oninput={(e) => app.updateSettings({ fontSize: Number(e.currentTarget.value) })}
				class="w-40 accent-primary"
			/>
		</div>
		<div class="flex items-center justify-between gap-4">
			<span class="text-sm">Indent width</span>
			{@render segmented(
				[
					{ value: 2, label: '2 spaces' },
					{ value: 4, label: '4 spaces' }
				],
				app.settings.tabSize,
				(tabSize) => app.updateSettings({ tabSize: tabSize as 2 | 4 }),
				'Indent width'
			)}
		</div>
		<div class="flex items-center justify-between gap-4">
			<span class="text-sm">Theme</span>
			{@render segmented(themes, app.settings.theme, (theme) => app.updateSettings({ theme }), 'Theme')}
		</div>
	</section>

	<Separator />

	<section class="space-y-4">
		<div>
			<h2 class="font-medium">Compiler for C, C++, Java, Go and Rust</h2>
			<p class="mt-1 text-sm text-muted-foreground">
				Python, JavaScript and TypeScript run in your browser. The other languages are sent to an online sandbox to
				compile and run.
			</p>
		</div>
		{@render segmented(runners, app.settings.runner, (runner) => app.updateSettings({ runner }), 'Code runner')}
		{#if app.settings.runner === 'wandbox'}
			<p class="text-sm text-muted-foreground">
				<a href="https://wandbox.org" target="_blank" rel="noreferrer" class="underline underline-offset-2">Wandbox</a>
				is free and needs no account, but it is shared: runs can take 10–40 seconds and it is sometimes busy. Your code
				is sent to it to be compiled.
			</p>
		{:else}
			<div class="space-y-2">
				<p class="text-sm text-muted-foreground">
					Run your own <a href="https://github.com/engineer-man/piston" target="_blank" rel="noreferrer" class="underline underline-offset-2">Piston</a>
					server (Docker) and install the c, c++, java, go and rust runtimes. Enable CORS if it is on another origin.
				</p>
				<div class="flex gap-2">
					<Input bind:value={pistonUrl} placeholder="http://localhost:2000" aria-label="Piston URL" />
					<Button variant="outline" onclick={savePiston}>Save &amp; test</Button>
				</div>
				{#if pistonStatus}<p class="text-sm text-muted-foreground">{pistonStatus}</p>{/if}
			</div>
		{/if}
	</section>

	<Separator />

	<section class="space-y-4">
		<div>
			<h2 class="font-medium">Your data</h2>
			<p class="mt-1 text-sm text-muted-foreground">
				Drafts, accepted solutions, attempts and flashcard progress live in this browser (IndexedDB). Nothing is sent to
				a server. Export a backup to move it to another browser.
			</p>
		</div>
		<div class="flex flex-wrap gap-2">
			<Button variant="outline" onclick={download}>Export backup</Button>
			<Button variant="outline" onclick={() => fileInput.click()}>Import backup</Button>
			<Button variant="destructive" onclick={wipe}>Delete everything</Button>
			<input bind:this={fileInput} type="file" accept="application/json,.json" class="hidden" onchange={upload} />
		</div>
		{#if dataStatus}<p class="text-sm text-muted-foreground">{dataStatus}</p>{/if}
	</section>
</div>
