import { describe, expect, it } from 'vitest';
import { closeBracket, dedent, indent, newline, toggleComment, type Edit, type EditorState } from './commands.js';
import { highlight } from './highlight.js';

/** `|` marks the cursor (or `[` … `]` a selection) in the test strings. */
function state(text: string, lang: 'py' | 'c' = 'c'): EditorState {
	const start = text.includes('[') ? text.indexOf('[') : text.indexOf('|');
	const clean = text.replace(/[|[\]]/g, '');
	const end = text.includes(']') ? text.indexOf(']') - 1 : start;
	return {
		value: clean,
		start,
		end,
		indentUnit: '    ',
		lineComment: lang === 'py' ? '#' : '//',
		blockOpeners: lang === 'py' ? [':'] : ['{', '[', '(']
	};
}

function apply(s: EditorState, e: Edit): string {
	const value = s.value.slice(0, e.from) + e.text + s.value.slice(e.to);
	return value.slice(0, e.selStart) + '|' + value.slice(e.selStart);
}

describe('editor commands', () => {
	it('keeps indentation and indents after a block opener', () => {
		const s = state('def f():|', 'py');
		expect(apply(s, newline(s))).toBe('def f():\n    |');
		const t = state('    x = 1|', 'py');
		expect(apply(t, newline(t))).toBe('    x = 1\n    |');
	});

	it('splits a bracket pair onto three lines', () => {
		const s = state('int f() {|}');
		expect(apply(s, newline(s))).toBe('int f() {\n    |\n}');
	});

	it('indents to the next tab stop and dedents selected lines', () => {
		const s = state('ab|');
		expect(apply(s, indent(s))).toBe('ab  |');
		const t = state('[    a\n    b]');
		expect(dedent(t).text).toBe('a\nb');
	});

	it('dedents a closing bracket typed on a blank line', () => {
		const s = state('if (x) {\n    y;\n    |');
		expect(apply(s, closeBracket(s, '}')!)).toBe('if (x) {\n    y;\n}|');
		expect(closeBracket(state('a |'), '}')).toBeNull();
	});

	it('toggles line comments', () => {
		const s = state('[a\n  b]', 'py');
		expect(toggleComment(s).text).toBe('# a\n#   b');
		const t = state('[# a\n# b]', 'py');
		expect(toggleComment(t).text).toBe('a\nb');
	});
});

describe('highlight', () => {
	it('escapes HTML and marks tokens', () => {
		const html = highlight('if x < 2: return "a<b"  # done', 'python');
		expect(html).toContain('<span class="tok-kw">if</span>');
		expect(html).toContain('&lt;');
		expect(html).toContain('<span class="tok-str">&quot;a&lt;b&quot;</span>'.replace(/&quot;/g, '"'));
		expect(html).toContain('<span class="tok-com"># done</span>');
	});
});
