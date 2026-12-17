<script lang="ts">
	import { getLanguage, type LangId } from '#lib/languages.js';
	import { cn } from '#lib/utils.js';
	import { highlight } from './highlight.js';
	import { closeBracket, dedent, indent, newline, toggleComment, type Edit, type EditorState } from './commands.js';

	interface Props {
		value: string;
		lang: LangId;
		tabSize?: number;
		fontSize?: number;
		/** Called on Ctrl/Cmd + Enter. */
		onrun?: () => void;
		label?: string;
		class?: string;
	}

	let {
		value = $bindable(''),
		lang,
		tabSize = 4,
		fontSize = 14,
		onrun,
		label = 'Code editor',
		class: className
	}: Props = $props();

	let textarea: HTMLTextAreaElement;

	const language = $derived(getLanguage(lang));
	// A trailing space keeps the last (empty) line's height in the highlight layer.
	const html = $derived(highlight(value, lang) + ' ');
	const lineNumbers = $derived(Array.from({ length: value.split('\n').length }, (_, i) => i + 1));

	function current(): EditorState {
		return {
			value: textarea.value,
			start: textarea.selectionStart,
			end: textarea.selectionEnd,
			indentUnit: ' '.repeat(tabSize),
			lineComment: language.lineComment,
			blockOpeners: language.blockOpeners
		};
	}

	/** Applies an edit through execCommand so Ctrl+Z still works. */
	function apply(edit: Edit) {
		textarea.focus();
		textarea.setSelectionRange(edit.from, edit.to);
		const ok =
			edit.text === ''
				? edit.from === edit.to || document.execCommand('delete')
				: document.execCommand('insertText', false, edit.text);
		if (!ok) {
			textarea.setRangeText(edit.text, edit.from, edit.to, 'end');
			value = textarea.value;
		}
		textarea.setSelectionRange(edit.selStart, edit.selEnd);
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.isComposing) return;
		const mod = e.ctrlKey || e.metaKey;
		if (mod && e.key === 'Enter') {
			e.preventDefault();
			onrun?.();
		} else if (e.key === 'Tab' && !mod && !e.altKey) {
			e.preventDefault();
			apply(e.shiftKey ? dedent(current()) : indent(current()));
		} else if (e.key === 'Enter' && !mod && !e.shiftKey && !e.altKey) {
			e.preventDefault();
			apply(newline(current()));
		} else if (mod && e.key === '/') {
			e.preventDefault();
			apply(toggleComment(current()));
		} else if ((e.key === '}' || e.key === ']' || e.key === ')') && !mod) {
			const edit = closeBracket(current(), e.key);
			if (edit) {
				e.preventDefault();
				apply(edit);
			}
		} else if (e.key === 'Escape') {
			// Lets keyboard users leave the editor (Tab indents while inside).
			textarea.blur();
		}
	}
</script>

<div
	class={cn('code-editor rounded-lg border bg-card focus-within:ring-3 focus-within:ring-ring/30', className)}
	style:--editor-font-size="{fontSize}px"
	style:tab-size={tabSize}
>
	<div class="editor-grid">
		<div class="gutter" aria-hidden="true">
			{#each lineNumbers as n (n)}<div>{n}</div>{/each}
		</div>
		<div class="code-stack">
			<pre class="code-layer" aria-hidden="true">{@html html}</pre>
			<textarea
				bind:this={textarea}
				bind:value
				class="code-layer code-input"
				spellcheck="false"
				autocapitalize="off"
				autocomplete="off"
				aria-label={label}
				rows="1"
				cols="1"
				{onkeydown}
			></textarea>
		</div>
	</div>
</div>

<style>
	.code-editor {
		overflow: auto;
		max-height: 70vh;
		font-family: ui-monospace, 'SFMono-Regular', 'Cascadia Code', Menlo, Consolas, 'Liberation Mono', monospace;
		font-size: var(--editor-font-size);
		font-variant-ligatures: none;
		line-height: 1.6;
	}
	.editor-grid {
		display: grid;
		grid-template-columns: auto 1fr;
		min-width: max-content;
		min-height: 20rem;
	}
	.gutter {
		position: sticky;
		left: 0;
		z-index: 1;
		padding: 0.75rem 0.6rem 0.75rem 0.9rem;
		text-align: right;
		color: var(--muted-foreground);
		background: var(--card);
		border-right: 1px solid var(--border);
		user-select: none;
		opacity: 0.75;
	}
	.code-stack {
		display: grid;
		min-width: 0;
	}
	.code-layer {
		grid-area: 1 / 1;
		margin: 0;
		padding: 0.75rem 1rem;
		border: 0;
		font: inherit;
		line-height: inherit;
		letter-spacing: normal;
		white-space: pre;
		overflow-wrap: normal;
		overflow: hidden;
		tab-size: inherit;
	}
	.code-input {
		width: 100%;
		height: 100%;
		color: transparent;
		caret-color: var(--foreground);
		background: transparent;
		resize: none;
		outline: none;
	}
	.code-input::selection {
		color: transparent;
		background: color-mix(in oklch, var(--primary) 22%, transparent);
	}
</style>
