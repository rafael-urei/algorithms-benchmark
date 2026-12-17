<script lang="ts">
	import { onDestroy } from 'svelte';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import PlayIcon from '@lucide/svelte/icons/play';
	import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
	import EyeIcon from '@lucide/svelte/icons/eye';
	import LoaderIcon from '@lucide/svelte/icons/loader-circle';
	import { getChapter, getProblem, neighbours } from '#lib/algorithms/catalog.js';
	import { getLanguage, type LangId } from '#lib/languages.js';
	import { app } from '#lib/storage/app.svelte.js';
	import { addAttempt, getDraft, saveDraft } from '#lib/storage/db.js';
	import { runSolution, preloadRuntime } from '#lib/runner/run.js';
	import { signatureLine, starterCode } from '#lib/runner/starter.js';
	import type { RunReport } from '#lib/runner/report.js';
	import { formatArgs, formatValue } from '#lib/format.js';
	import CodeEditor from '#lib/editor/CodeEditor.svelte';
	import CodeBlock from '#lib/editor/CodeBlock.svelte';
	import LanguageSelect from '#lib/components/LanguageSelect.svelte';
	import ResultsPanel from '#lib/components/ResultsPanel.svelte';
	import RichText from '#lib/components/RichText.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Kbd } from '#lib/components/ui/kbd/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const problem = $derived(getProblem(data.slug)!);
	const chapter = $derived(getChapter(problem.chapter));
	const nav = $derived(neighbours(problem.slug));

	let lang = $state<LangId>(app.settings.language);
	const language = $derived(getLanguage(lang));
	const accepted = $derived(app.solution(problem.slug, lang));

	let code = $state('');
	/** What is in the editor was loaded for this problem/language, with this content. */
	let loaded = $state<{ slug: string; lang: LangId; code: string } | null>(null);
	let saved = $state(true);

	let report = $state<RunReport | null>(null);
	let running = $state(false);
	let status = $state('');
	let testsSeen = $state(0);
	let lastSize = $state<number | null>(null);
	let error = $state('');

	// ---- drafts: load per problem + language, save while typing ----
	let pending: { slug: string; lang: LangId; code: string } | null = null;
	let timer: ReturnType<typeof setTimeout> | undefined;

	function flush() {
		clearTimeout(timer);
		if (!pending) return;
		const p = pending;
		pending = null;
		saveDraft(p.slug, p.lang, p.code).then(() => (saved = true));
	}

	$effect(() => {
		const slug = problem.slug;
		const l = lang;
		let cancelled = false;
		getDraft(slug, l).then((draft) => {
			if (cancelled) return;
			const initial = draft?.code ?? starterCode(problem, l);
			code = initial;
			loaded = { slug, lang: l, code: initial };
			report = null;
			error = '';
		});
		return () => {
			cancelled = true;
			flush();
			loaded = null;
		};
	});

	$effect(() => {
		if (!loaded || code === loaded.code) return;
		pending = { slug: loaded.slug, lang: loaded.lang, code };
		saved = false;
		clearTimeout(timer);
		timer = setTimeout(flush, 400);
	});

	onDestroy(flush);

	function setLang(next: LangId) {
		if (next === lang) return;
		flush();
		lang = next;
		app.updateSettings({ language: next });
		preloadRuntime(next);
	}

	$effect(() => {
		preloadRuntime(lang);
	});

	function reset() {
		if (confirm('Replace your code with the empty starter? Your accepted solution (if any) stays saved.')) {
			code = starterCode(problem, lang);
			report = null;
		}
	}

	function loadAccepted() {
		if (accepted && confirm('Replace the editor contents with your last accepted solution?')) code = accepted.code;
	}

	async function run() {
		if (running || !loaded) return;
		flush();
		running = true;
		report = null;
		error = '';
		testsSeen = 0;
		lastSize = null;
		status = 'Starting…';
		const runFor = { slug: problem.slug, lang, code };
		try {
			const result = await runSolution(problem, runFor.lang, runFor.code, app.settings, {
				onStatus: (s) => (status = s),
				onLine: (stream, text) => {
					if (stream !== 'out') return;
					if (text.startsWith('@@T ') || text.startsWith('@@E ')) testsSeen++;
					else if (text.startsWith('@@B ')) lastSize = Number(text.split(' ')[1]);
				}
			});
			// Ignore the result if the user switched problem or language meanwhile.
			if (runFor.slug !== problem.slug || runFor.lang !== lang) return;
			report = result;
			await addAttempt({
				problemId: runFor.slug,
				lang: runFor.lang,
				at: Date.now(),
				accepted: result.accepted,
				testsPassed: result.tests.filter((t) => t.passed).length,
				slope: result.complexity?.slope
			});
			if (result.accepted) await app.saveSolution(runFor.slug, runFor.lang, runFor.code, result.complexity?.slope);
		} catch (e) {
			error = e instanceof Error ? e.message : String(e);
		} finally {
			running = false;
			status = '';
		}
	}
</script>

<svelte:head><title>{problem.title} · Algorithm Drills</title></svelte:head>

<div class="mx-auto max-w-3xl">
	<div class="mb-6 flex items-center gap-2">
		<Button href="/" variant="ghost" size="sm" class="-ml-2.5"><ArrowLeftIcon /> All algorithms</Button>
		<div class="ml-auto flex gap-1">
			<Button href={nav.prev ? `/practice/${nav.prev.slug}` : undefined} disabled={!nav.prev} variant="outline" size="icon-sm" aria-label="Previous algorithm">
				<ChevronLeftIcon />
			</Button>
			<Button href={nav.next ? `/practice/${nav.next.slug}` : undefined} disabled={!nav.next} variant="outline" size="icon-sm" aria-label="Next algorithm">
				<ChevronRightIcon />
			</Button>
		</div>
	</div>

	<header class="mb-6">
		<p class="text-xs font-medium tracking-wide text-muted-foreground uppercase">Chapter {problem.chapter} · {chapter?.title}</p>
		<div class="mt-1 flex flex-wrap items-center gap-3">
			<h1 class="text-2xl font-semibold tracking-tight">{problem.title}</h1>
			<Badge variant="outline" class="font-mono" title="Target time complexity">{problem.bigO}</Badge>
			{#each app.solvedLangs(problem.slug) as l (l)}
				<Badge variant="secondary" class="font-mono text-success">✓ {getLanguage(l).short}</Badge>
			{/each}
		</div>
		<p class="mt-2 text-muted-foreground">{problem.summary}</p>
	</header>

	<section class="space-y-3 leading-relaxed">
		{#each problem.description as paragraph, i (i)}
			<p><RichText text={paragraph} /></p>
		{/each}
	</section>

	<details class="group mt-4 rounded-lg border px-4 py-2">
		<summary class="cursor-pointer text-sm font-medium">Hints</summary>
		<ol class="mt-2 mb-1 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
			{#each problem.hints as hint, i (i)}<li><RichText text={hint} /></li>{/each}
		</ol>
	</details>

	<section class="mt-6">
		<h2 class="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">The three tests</h2>
		<ol class="divide-y rounded-lg border font-mono text-xs">
			{#each problem.tests as test, i (i)}
				<li class="flex flex-wrap gap-x-3 gap-y-0.5 px-3 py-2">
					<span class="text-muted-foreground">{i + 1}.</span>
					<span class="break-all">{formatArgs(problem, test.args)}</span>
					<span class="text-muted-foreground">→</span>
					<span class="break-all">{formatValue(test.expected)}</span>
				</li>
			{/each}
		</ol>
		<p class="mt-2 text-xs text-muted-foreground">
			Then it is timed on inputs from n = {problem.benchmark.sizes[0].toLocaleString()} to {problem.benchmark.sizes.at(-1)?.toLocaleString()}
			to estimate how fast it grows.
		</p>
	</section>

	<section class="mt-8">
		<div class="mb-2 flex flex-wrap items-center gap-2">
			<LanguageSelect value={lang} onchange={setLang} />
			<span class="text-xs text-muted-foreground">
				{language.runtime === 'browser' ? 'Runs in your browser' : `Compiled on ${app.settings.runner === 'piston' ? 'your Piston server' : 'Wandbox'}`}
			</span>
			<div class="ml-auto flex gap-1">
				<Button variant="ghost" size="sm" onclick={reset} title="Start over from the empty starter">
					<RotateCcwIcon /> Reset
				</Button>
				<Dialog.Root>
					<Dialog.Trigger>
						{#snippet child({ props })}
							<Button {...props} variant="ghost" size="sm"><EyeIcon /> Solution</Button>
						{/snippet}
					</Dialog.Trigger>
					<Dialog.Content class="sm:max-w-2xl">
						<Dialog.Header>
							<Dialog.Title>{problem.title} in {language.label}</Dialog.Title>
							<Dialog.Description>A reference answer. Peeking is fine: close it and write it again from memory.</Dialog.Description>
						</Dialog.Header>
						<CodeBlock code={problem.solutions[lang]} {lang} class="max-h-[60vh]" />
					</Dialog.Content>
				</Dialog.Root>
				<Button onclick={run} disabled={running || !loaded} size="sm">
					{#if running}<LoaderIcon class="animate-spin" />{:else}<PlayIcon />{/if}
					Run
					<Kbd class="ml-1 hidden bg-primary-foreground/15 text-primary-foreground sm:inline-flex">Ctrl ↵</Kbd>
				</Button>
			</div>
		</div>

		<p class="mb-2 overflow-x-auto font-mono text-xs whitespace-nowrap text-muted-foreground">{signatureLine(problem, lang)}</p>

		<CodeEditor
			bind:value={code}
			{lang}
			tabSize={app.settings.tabSize}
			fontSize={app.settings.fontSize}
			onrun={run}
			label="{problem.title} solution in {language.label}"
		/>

		<div class="mt-2 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
			<span>{loaded ? (saved ? 'Saved in this browser' : 'Saving…') : 'Loading…'}</span>
			{#if accepted}
				<span>·</span>
				<span>Accepted {new Date(accepted.acceptedAt).toLocaleDateString()}</span>
				{#if accepted.code !== code}
					<button class="underline underline-offset-2 hover:text-foreground" onclick={loadAccepted}>load it</button>
				{/if}
			{/if}
			<span class="ml-auto hidden sm:inline">Tab indents · Ctrl / comments · Esc leaves the editor</span>
		</div>
	</section>

	<section class="mt-6">
		{#if running}
			<div class="flex items-center gap-3 rounded-xl border px-4 py-3 text-sm" aria-live="polite">
				<LoaderIcon class="size-4 animate-spin text-muted-foreground" />
				<span>{status}</span>
				{#if testsSeen || lastSize}
					<span class="ml-auto font-mono text-xs text-muted-foreground">
						tests {testsSeen}/3{#if lastSize} · n = {lastSize.toLocaleString()}{/if}
					</span>
				{/if}
			</div>
		{:else if error}
			<div class="rounded-xl border border-destructive/40 px-4 py-3 text-sm text-destructive">{error}</div>
		{:else if report}
			<ResultsPanel {report} {problem} />
			{#if report.accepted}
				<p class="mt-3 text-center text-sm text-muted-foreground">
					Saved as your {language.label} solution. It will come back in
					<a href="/review" class="underline underline-offset-2">flashcard review</a>.
					{#if nav.next}Next up: <a href="/practice/{nav.next.slug}" class="underline underline-offset-2">{nav.next.title}</a>.{/if}
				</p>
			{/if}
		{/if}
	</section>
</div>
