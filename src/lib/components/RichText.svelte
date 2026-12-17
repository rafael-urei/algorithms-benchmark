<script lang="ts">
	import { inlineCode } from '#lib/format.js';

	let { text }: { text: string } = $props();
</script>

{#each inlineCode(text) as part, i (i)}{#if part.code}<code
			class="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]">{part.text}</code
		>{:else}{part.text}{/if}{/each}
