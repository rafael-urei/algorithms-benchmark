<script lang="ts">
	import { PROBLEMS, getChapter, getProblem } from '#lib/algorithms/catalog.js';
	import { app } from '#lib/storage/app.svelte.js';
	import { formatDays, previewLabel, newCard, type Rating } from '#lib/storage/srs.js';
	import { relativeDay } from '#lib/format.js';
	import { getLanguage, type LangId } from '#lib/languages.js';
	import CodeBlock from '#lib/editor/CodeBlock.svelte';
	import LanguageSelect from '#lib/components/LanguageSelect.svelte';
	import RichText from '#lib/components/RichText.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Kbd } from '#lib/components/ui/kbd/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';

	let queue = $state<string[]>([]);
	let index = $state(0);
	let flipped = $state(false);
	let reviewed = $state(0);
	let started = $state(false);
	let lang = $state<LangId>(app.settings.language);

	const problem = $derived(queue[index] ? getProblem(queue[index]) : undefined);
	const card = $derived(problem ? (app.cards[problem.slug] ?? newCard(problem.slug)) : undefined);
	const mine = $derived(problem ? app.solution(problem.slug, lang) : undefined);
	const finished = $derived(started && index >= queue.length);

	function begin(ids: string[]) {
		queue = ids;
		index = 0;
		reviewed = 0;
		flipped = false;
		started = true;
	}

	function startDue() {
		begin(app.dueCards.map((c) => c.problemId).filter((id) => getProblem(id)));
	}

	function startAll() {
		const ids = PROBLEMS.map((p) => p.slug);
		for (let i = ids.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[ids[i], ids[j]] = [ids[j], ids[i]];
		}
		begin(ids);
	}

	async function rate(rating: Rating) {
		if (!problem || !flipped) return;
		const id = problem.slug;
		await app.review(id, rating);
		reviewed++;
		// Cards you forgot come back once more at the end of this session.
		if (rating === 'again') queue = [...queue, id];
		index++;
		flipped = false;
	}

	const ratings: { rating: Rating; label: string; key: string; variant: 'outline' | 'secondary' | 'default' }[] = [
		{ rating: 'again', label: 'Again', key: '1', variant: 'outline' },
		{ rating: 'hard', label: 'Hard', key: '2', variant: 'outline' },
		{ rating: 'good', label: 'Good', key: '3', variant: 'default' },
		{ rating: 'easy', label: 'Easy', key: '4', variant: 'outline' }
	];

	function onkeydown(e: KeyboardEvent) {
		if (!problem || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
		if (e.ctrlKey || e.metaKey || e.altKey) return;
		if (!flipped && (e.key === ' ' || e.key === 'Enter')) {
			e.preventDefault();
			flipped = true;
		} else if (flipped) {
			const r = ratings.find((x) => x.key === e.key);
			if (r) {
				e.preventDefault();
				rate(r.rating);
			}
		}
	}

	function setLang(l: LangId) {
		lang = l;
		app.updateSettings({ language: l });
	}
</script>

<svelte:window {onkeydown} />
<svelte:head><title>Review · Algorithm Drills</title></svelte:head>

<div class="mx-auto max-w-2xl">
	{#if !started || finished}
		<section class="py-10 text-center">
			{#if finished}
				<h1 class="text-2xl font-semibold tracking-tight">Session done</h1>
				<p class="mt-2 text-muted-foreground">You reviewed {reviewed} card{reviewed === 1 ? '' : 's'}.</p>
			{:else}
				<h1 class="text-2xl font-semibold tracking-tight">Flashcards</h1>
				<p class="mx-auto mt-2 max-w-md text-balance text-muted-foreground">
					Recall how each algorithm works, its Big O and its code, then rate yourself. Cards you know well come back
					less often.
				</p>
			{/if}

			<div class="mt-8 flex flex-col items-center gap-3">
				{#if app.dueCards.length > 0}
					<Button onclick={startDue}>Review {app.dueCards.length} due card{app.dueCards.length === 1 ? '' : 's'}</Button>
				{:else}
					<p class="text-sm">
						Nothing due.
						{#if app.nextDue}Next card {relativeDay(app.nextDue, app.now)}.{/if}
					</p>
				{/if}
				<Button variant="outline" onclick={startAll}>Practice all {PROBLEMS.length} cards anyway</Button>
			</div>

			<ul class="mx-auto mt-10 max-w-sm divide-y rounded-xl border text-left text-sm">
				{#each PROBLEMS as p (p.slug)}
					{@const c = app.cards[p.slug]}
					<li class="flex items-center justify-between px-4 py-2">
						<span>{p.title}</span>
						<span class="text-xs text-muted-foreground">
							{#if !c || c.reps === 0 && !c.lastReview}new{:else if c.due <= app.now}due{:else}{relativeDay(c.due, app.now)} · every {formatDays(c.interval)}{/if}
						</span>
					</li>
				{/each}
			</ul>
		</section>
	{:else if problem && card}
		<div class="mb-4 flex items-center justify-between text-sm text-muted-foreground">
			<span>Card {Math.min(index + 1, queue.length)} of {queue.length}</span>
			<LanguageSelect value={lang} onchange={setLang} class="w-36" />
		</div>

		<article class="rounded-xl border">
			<div class="p-6 text-center">
				<p class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
					Chapter {problem.chapter} · {getChapter(problem.chapter)?.title}
				</p>
				<h1 class="mt-2 text-2xl font-semibold tracking-tight">{problem.title}</h1>
				{#if !flipped}
					<ul class="mx-auto mt-6 max-w-sm space-y-2 text-left text-muted-foreground">
						<li>• What problem does it solve, and how?</li>
						<li>• What is its Big O?</li>
						<li>• How would you write it in {getLanguage(lang).label}?</li>
					</ul>
					<Button class="mt-8" onclick={() => (flipped = true)}>Show answer <Kbd class="ml-1 bg-primary-foreground/15 text-primary-foreground">Space</Kbd></Button>
				{/if}
			</div>

			{#if flipped}
				<div class="space-y-5 border-t p-6">
					<div class="flex flex-wrap justify-center gap-2">
						<Badge variant="outline" class="font-mono">time {problem.bigO}</Badge>
						{#if problem.spaceO}<Badge variant="outline" class="font-mono">space {problem.spaceO}</Badge>{/if}
					</div>
					<p class="text-center text-muted-foreground">{problem.summary}</p>
					<ul class="space-y-1.5 text-sm">
						{#each problem.keyIdeas as idea, i (i)}
							<li class="flex gap-2"><span class="text-muted-foreground">→</span><span><RichText text={idea} /></span></li>
						{/each}
					</ul>

					<Tabs.Root value={mine ? 'mine' : 'reference'}>
						<Tabs.List>
							<Tabs.Trigger value="reference">Reference</Tabs.Trigger>
							<Tabs.Trigger value="mine" disabled={!mine}>Your solution</Tabs.Trigger>
						</Tabs.List>
						<Tabs.Content value="reference">
							<CodeBlock code={problem.solutions[lang]} {lang} />
						</Tabs.Content>
						<Tabs.Content value="mine">
							{#if mine}<CodeBlock code={mine.code} {lang} />{/if}
						</Tabs.Content>
					</Tabs.Root>
					<p class="text-center text-sm">
						<a href="/practice/{problem.slug}" class="text-muted-foreground underline underline-offset-2 hover:text-foreground">
							Write it again in the editor →
						</a>
					</p>
				</div>

				<div class="grid grid-cols-4 gap-2 border-t p-4">
					{#each ratings as r (r.rating)}
						<Button variant={r.variant} onclick={() => rate(r.rating)} class="h-auto flex-col gap-0 py-2">
							<span>{r.label}</span>
							<span class="text-[11px] opacity-70">{previewLabel(card, r.rating)} · {r.key}</span>
						</Button>
					{/each}
				</div>
			{/if}
		</article>
	{/if}
</div>
