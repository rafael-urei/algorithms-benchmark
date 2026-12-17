<script lang="ts">
	import CheckIcon from '@lucide/svelte/icons/circle-check';
	import XIcon from '@lucide/svelte/icons/circle-x';
	import AlertIcon from '@lucide/svelte/icons/triangle-alert';
	import type { Problem } from '#lib/algorithms/types.js';
	import type { RunReport } from '#lib/runner/report.js';
	import { MAX_SLOPE } from '#lib/runner/complexity.js';
	import { formatArgs, formatDuration, formatRaw, formatSize, formatValue } from '#lib/format.js';
	import { Badge } from '#lib/components/ui/badge/index.js';

	let { report, problem }: { report: RunReport; problem: Problem } = $props();

	const headline = $derived.by(() => {
		if (report.accepted) return { text: 'Accepted', tone: 'good' };
		switch (report.phase) {
			case 'compile':
				return { text: 'Compilation error', tone: 'bad' };
			case 'timeout':
				return { text: 'Time limit exceeded', tone: 'bad' };
			case 'runtime':
				return { text: 'Runtime error', tone: 'bad' };
			case 'network':
				return { text: "Couldn't run the code", tone: 'warn' };
		}
		const passed = report.tests.filter((t) => t.passed).length;
		if (passed === report.tests.length) {
			if (report.complexity && !report.complexity.passed) return { text: 'Tests pass, but it grows too fast', tone: 'bad' };
			if (report.lint.length) return { text: 'Tests pass, but it breaks a rule', tone: 'bad' };
		}
		return { text: `Not yet: ${passed} of ${report.tests.length} tests pass`, tone: 'bad' };
	});

	const c = $derived(report.complexity);
	const maxNs = $derived(Math.max(1, ...(c?.points.map((p) => p.ns) ?? [1])));
</script>

<section class="rounded-xl border" aria-live="polite">
	<header class="flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-3">
		{#if headline.tone === 'good'}
			<CheckIcon class="size-5 text-success" />
		{:else if headline.tone === 'warn'}
			<AlertIcon class="size-5 text-warning" />
		{:else}
			<XIcon class="size-5 text-destructive" />
		{/if}
		<h2 class="font-semibold">{headline.text}</h2>
		<span class="ml-auto text-xs text-muted-foreground">{report.runner} · {(report.durationMs / 1000).toFixed(1)} s</span>
	</header>

	<div class="space-y-5 p-4">
		{#if report.message && report.phase !== 'compile'}
			<p class="text-sm">{report.message}</p>
		{/if}

		{#if report.phase === 'compile' && report.compileOutput}
			<pre class="max-h-72 overflow-auto rounded-lg bg-muted p-3 font-mono text-xs whitespace-pre-wrap">{report.compileOutput}</pre>
		{/if}

		{#if report.lint.length}
			<ul class="space-y-1">
				{#each report.lint as message (message)}
					<li class="flex items-start gap-2 text-sm text-warning">
						<AlertIcon class="mt-0.5 size-4 shrink-0" />{message}
					</li>
				{/each}
			</ul>
		{/if}

		{#if report.phase !== 'compile' && report.phase !== 'network'}
			<div>
				<h3 class="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">Tests</h3>
				<ol class="space-y-2">
					{#each report.tests as test, i (i)}
						<li class="rounded-lg border px-3 py-2 text-sm">
							<div class="flex items-center gap-2">
								{#if test.passed}<CheckIcon class="size-4 text-success" />{:else}<XIcon class="size-4 text-destructive" />{/if}
								<span class="font-medium">Test {i + 1}</span>
								<span class="text-muted-foreground">· {test.label}</span>
							</div>
							<dl class="mt-1.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 font-mono text-xs">
								<dt class="text-muted-foreground">input</dt>
								<dd class="break-all">{formatArgs(problem, test.args)}</dd>
								<dt class="text-muted-foreground">expected</dt>
								<dd class="break-all">{formatValue(test.expected)}</dd>
								{#if test.error}
									<dt class="text-destructive">error</dt>
									<dd class="break-all text-destructive">{test.error}</dd>
								{:else if test.actual !== undefined}
									<dt class={test.passed ? 'text-muted-foreground' : 'text-destructive'}>got</dt>
									<dd class="break-all {test.passed ? '' : 'text-destructive'}">{formatRaw(test.actual)}</dd>
								{/if}
							</dl>
						</li>
					{/each}
				</ol>
			</div>
		{/if}

		{#if c}
			<div>
				<h3 class="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">Growth (Big O)</h3>
				<div class="rounded-lg border px-3 py-2 text-sm">
					<div class="flex flex-wrap items-center gap-2">
						{#if c.passed}<CheckIcon class="size-4 text-success" />{:else}<XIcon class="size-4 text-destructive" />{/if}
						<span>Target <Badge variant="outline" class="font-mono">{c.expected}</Badge></span>
						<span class="text-muted-foreground">·</span>
						<span>
							Measured
							{#if c.slope !== undefined}
								<span class="font-mono">≈ n<sup>{c.slope.toFixed(2)}</sup></span>
							{/if}
							<span class="text-muted-foreground">({c.measured})</span>
						</span>
					</div>
					{#if !c.passed && c.slope !== undefined}
						<p class="mt-1 text-xs text-muted-foreground">
							{c.expected} should grow no faster than about n<sup>{MAX_SLOPE[c.expected].toFixed(2)}</sup> here.
						</p>
					{/if}
					{#if c.note}<p class="mt-1 text-xs text-muted-foreground">{c.note}</p>{/if}

					{#if c.points.length}
						<table class="mt-3 w-full font-mono text-xs">
							<thead class="text-muted-foreground">
								<tr><th class="w-16 text-left font-normal">n</th><th class="text-left font-normal">time per call</th></tr>
							</thead>
							<tbody>
								{#each c.points as point (point.n)}
									<tr>
										<td class="py-0.5">{formatSize(point.n)}</td>
										<td class="py-0.5">
											<div class="flex items-center gap-2">
												<div class="h-1.5 rounded-full bg-primary/60" style:width="{Math.max(2, (point.ns / maxNs) * 70)}%"></div>
												<span class="whitespace-nowrap">{formatDuration(point.ns)}</span>
											</div>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					{/if}
				</div>
			</div>
		{/if}

		{#if report.stdout || report.stderr}
			<details class="group" open={!!report.stderr && !report.accepted}>
				<summary class="cursor-pointer text-xs font-medium tracking-wide text-muted-foreground uppercase">Output</summary>
				{#if report.stdout}
					<pre class="mt-2 max-h-60 overflow-auto rounded-lg bg-muted p-3 font-mono text-xs whitespace-pre-wrap">{report.stdout}</pre>
				{/if}
				{#if report.stderr}
					<pre class="mt-2 max-h-60 overflow-auto rounded-lg bg-muted p-3 font-mono text-xs whitespace-pre-wrap text-destructive">{report.stderr}</pre>
				{/if}
			</details>
		{/if}
	</div>
</section>
