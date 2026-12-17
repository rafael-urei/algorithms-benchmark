/**
 * Pure editing operations for the code editor. Each returns the range to replace,
 * the new text and where the selection goes afterwards, so the component can
 * apply it with the browser's undo history intact.
 */

export interface Edit {
	from: number;
	to: number;
	text: string;
	selStart: number;
	selEnd: number;
}

export interface EditorState {
	value: string;
	start: number;
	end: number;
	indentUnit: string;
	lineComment: string;
	blockOpeners: string[];
}

const CLOSERS: Record<string, string> = { '{': '}', '[': ']', '(': ')' };

function lineStartAt(value: string, pos: number): number {
	return value.lastIndexOf('\n', pos - 1) + 1;
}

function lineEndAt(value: string, pos: number): number {
	const i = value.indexOf('\n', pos);
	return i === -1 ? value.length : i;
}

/** Full lines covered by the selection (a selection ending at column 0 excludes that line). */
function selectedLines(s: EditorState) {
	const from = lineStartAt(s.value, s.start);
	const endPos = s.end > s.start && s.value[s.end - 1] === '\n' ? s.end - 1 : s.end;
	const to = lineEndAt(s.value, endPos);
	return { from, to, lines: s.value.slice(from, to).split('\n') };
}

export function indent(s: EditorState): Edit {
	if (s.start === s.end) {
		// Insert spaces up to the next tab stop.
		const col = s.start - lineStartAt(s.value, s.start);
		const width = s.indentUnit.length - (col % s.indentUnit.length);
		const text = ' '.repeat(width || s.indentUnit.length);
		return { from: s.start, to: s.end, text, selStart: s.start + text.length, selEnd: s.start + text.length };
	}
	const { from, to, lines } = selectedLines(s);
	const text = lines.map((l) => (l.length ? s.indentUnit + l : l)).join('\n');
	const firstAdded = lines[0].length ? s.indentUnit.length : 0;
	return { from, to, text, selStart: s.start + firstAdded, selEnd: s.end + (text.length - (to - from)) };
}

function stripIndent(line: string, unit: string): string {
	if (line.startsWith('\t')) return line.slice(1);
	let i = 0;
	while (i < unit.length && line[i] === ' ') i++;
	return line.slice(i);
}

export function dedent(s: EditorState): Edit {
	const { from, to, lines } = selectedLines(s);
	const newLines = lines.map((l) => stripIndent(l, s.indentUnit));
	const text = newLines.join('\n');
	const removedFirst = lines[0].length - newLines[0].length;
	const selStart = Math.max(from, s.start - removedFirst);
	const selEnd = Math.max(selStart, s.end - (to - from - text.length));
	return { from, to, text, selStart, selEnd };
}

export function newline(s: EditorState): Edit {
	const lineStart = lineStartAt(s.value, s.start);
	const before = s.value.slice(lineStart, s.start);
	const indentation = before.match(/^[ \t]*/)![0];
	const trimmed = before.trimEnd();
	const opens = s.blockOpeners.some((o) => trimmed.endsWith(o));
	const next = s.value[s.end];
	const opener = trimmed[trimmed.length - 1];
	const inner = '\n' + indentation + (opens ? s.indentUnit : '');
	// Between a bracket pair: put the closing bracket on its own line.
	if (opens && opener in CLOSERS && next === CLOSERS[opener]) {
		const text = inner + '\n' + indentation;
		return { from: s.start, to: s.end, text, selStart: s.start + inner.length, selEnd: s.start + inner.length };
	}
	return { from: s.start, to: s.end, text: inner, selStart: s.start + inner.length, selEnd: s.start + inner.length };
}

/** Typing a closing bracket on a blank line removes one level of indentation first. */
export function closeBracket(s: EditorState, char: string): Edit | null {
	if (s.start !== s.end) return null;
	const lineStart = lineStartAt(s.value, s.start);
	const before = s.value.slice(lineStart, s.start);
	if (before.length === 0 || before.trim() !== '') return null;
	const reduced = stripIndent(before, s.indentUnit);
	const text = reduced + char;
	return { from: lineStart, to: s.start, text, selStart: lineStart + text.length, selEnd: lineStart + text.length };
}

export function toggleComment(s: EditorState): Edit {
	const { from, to, lines } = selectedLines(s);
	const prefix = s.lineComment;
	const nonEmpty = lines.filter((l) => l.trim());
	const allCommented = nonEmpty.length > 0 && nonEmpty.every((l) => l.trimStart().startsWith(prefix));
	let newLines: string[];
	if (allCommented) {
		newLines = lines.map((l) => {
			const i = l.indexOf(prefix);
			if (i === -1 || l.slice(0, i).trim()) return l;
			const after = l.slice(i + prefix.length);
			return l.slice(0, i) + (after.startsWith(' ') ? after.slice(1) : after);
		});
	} else {
		const minIndent = Math.min(...nonEmpty.map((l) => l.match(/^[ \t]*/)![0].length));
		newLines = lines.map((l) => (l.trim() ? l.slice(0, minIndent) + prefix + ' ' + l.slice(minIndent) : l));
	}
	const text = newLines.join('\n');
	const delta = text.length - (to - from);
	const firstDelta = newLines[0].length - lines[0].length;
	return {
		from,
		to,
		text,
		selStart: Math.max(from, s.start + firstDelta),
		selEnd: s.start === s.end ? Math.max(from, s.start + firstDelta) : s.end + delta
	};
}
