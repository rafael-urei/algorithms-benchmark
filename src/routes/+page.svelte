<script lang="ts">
	import SearchIcon from '@lucide/svelte/icons/search';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { CATALOG, CHAPTERS, PROBLEMS } from '#lib/algorithms/catalog.js';
	import type { CatalogEntry } from '#lib/algorithms/types.js';
	import { getLanguage } from '#lib/languages.js';
	import { app } from '#lib/storage/app.svelte.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';

	let query = $state('');

	function matches(e: CatalogEntry, q: string): boolean {
		if (!q) return true;
		const chapter = CHAPTERS.find((c) => c.number === e.chapter)?.title ?? '';
		return [e.title, e.summary, e.bigO, chapter, `chapter ${e.chapter}`].some((s) => s.toLowerCase().includes(q));
	}

	const groups = $derived.by(() => {
		const q = query.trim().toLowerCase();
		return CHAPTERS.map((chapter) => ({
			chapter,
			entries: CATALOG.filter((e) => e.chapter === chapter.number && matches(e, q))
		})).filter((g) => g.entries.length > 0);
	});

	const due = $derived(app.dueCards.length);
</script>

<svelte:head><title>Algorithm Drills</title></svelte:head>

<div class="mx-auto max-w-2xl">
	<section class="mb-8 text-center">
		<h1 class="text-3xl font-semibold tracking-tight">Train the classics</h1>
		<p class="mx-auto mt-3 max-w-xl text-balance text-muted-foreground">
			Write the algorithms from <em>Grokking Algorithms</em> yourself. An exercise counts when it passes its three
			tests and grows no faster than its target Big O.
		</p>
	</section>

	<section class="mb-8 grid grid-cols-2 gap-3">
		<div class="rounded-xl border p-4">
			<div class="text-sm text-muted-foreground">Solved</div>
			<div class="mt-1 text-2xl font-semibold tabular-nums">
				{app.solvedCount}<span class="text-base font-normal text-muted-foreground"> / {PROBLEMS.length}</span>
			</div>
		</div>
		<div class="flex items-center justify-between gap-2 rounded-xl border p-4">
			<div>
				<div class="text-sm text-muted-foreground">Flashcards due</div>
				<div class="mt-1 text-2xl font-semibold tabular-nums">{due}</div>
			</div>
			<Button href="/review" variant={due > 0 ? 'default' : 'outline'} size="sm">Review</Button>
		</div>
	</section>

	<div class="relative mb-6">
		<SearchIcon class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
		<Input bind:value={query} placeholder="Search algorithms, chapters or Big O…" class="pl-9" aria-label="Search" />
	</div>

	<div class="space-y-6">
		{#each groups as { chapter, entries } (chapter.number)}
			<section>
				<h2 class="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
					Chapter {chapter.number} · {chapter.title}
				</h2>
				<ul class="divide-y rounded-xl border">
					{#each entries as entry (entry.slug)}
						{@const solved = app.solvedLangs(entry.slug)}
						<li>
							{#if entry.status === 'ready'}
								<a
									href="/practice/{entry.slug}"
									class="group flex items-center gap-3 px-4 py-3 transition-colors first:rounded-t-xl last:rounded-b-xl hover:bg-muted/50"
								>
									<div class="min-w-0 flex-1">
										<div class="flex flex-wrap items-center gap-2">
											<span class="font-medium">{entry.title}</span>
											{#each solved as lang (lang)}
												<Badge variant="secondary" class="font-mono text-success">✓ {getLanguage(lang).short}</Badge>
											{/each}
										</div>
										<p class="truncate text-sm text-muted-foreground">{entry.summary}</p>
									</div>
									<Badge variant="outline" class="font-mono">{entry.bigO}</Badge>
									<ChevronRightIcon class="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
								</a>
							{:else}
								<div class="flex items-center gap-3 px-4 py-3 opacity-60">
									<div class="min-w-0 flex-1">
										<span class="font-medium">{entry.title}</span>
										<p class="truncate text-sm text-muted-foreground">{entry.summary}</p>
									</div>
									<Badge variant="outline" class="font-mono">{entry.bigO}</Badge>
									<Badge variant="ghost" class="w-12 justify-center">Soon</Badge>
								</div>
							{/if}
						</li>
					{/each}
				</ul>
			</section>
		{:else}
			<p class="py-10 text-center text-sm text-muted-foreground">Nothing matches “{query}”.</p>
		{/each}
	</div>
</div>
