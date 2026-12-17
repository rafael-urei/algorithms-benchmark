<script lang="ts">
	import type { LangId } from '#lib/languages.js';
	import { cn } from '#lib/utils.js';
	import { highlight } from './highlight.js';

	let { code, lang, class: className }: { code: string; lang: LangId; class?: string } = $props();
</script>

<pre class={cn('code-block rounded-lg border bg-card p-4 text-[13px] leading-relaxed', className)}><code
		>{@html highlight(code.trimEnd(), lang)}</code
	></pre>

<style>
	.code-block {
		overflow: auto;
		font-family: ui-monospace, 'SFMono-Regular', 'Cascadia Code', Menlo, Consolas, 'Liberation Mono', monospace;
		tab-size: 4;
		font-variant-ligatures: none;
	}
</style>
