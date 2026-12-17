import { getLanguage, type LangId } from '#lib/languages.js';

/**
 * A tiny regex highlighter: comments, strings, numbers, keywords, built-ins and
 * function calls. Good enough for short algorithm snippets, no dependencies.
 */

type Kind = 'com' | 'str' | 'num' | 'kw' | 'bi' | 'fn';

interface Grammar {
	regex: RegExp;
	keywords: Set<string>;
	builtins: Set<string>;
}

const cache = new Map<LangId, Grammar>();

function grammar(lang: LangId): Grammar {
	let g = cache.get(lang);
	if (g) return g;
	const l = getLanguage(lang);
	const parts: string[] = [];
	// 1: comments
	if (lang === 'python') parts.push(String.raw`(#.*)`);
	else parts.push(String.raw`(\/\/.*|\/\*[\s\S]*?(?:\*\/|$))`);
	// 2: strings
	if (lang === 'python') {
		parts.push(String.raw`("""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?)`);
	} else if (lang === 'javascript' || lang === 'typescript') {
		parts.push(String.raw`("(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?|\`(?:[^\`\\]|\\.)*\`?)`);
	} else if (lang === 'go') {
		parts.push(String.raw`("(?:[^"\\\n]|\\.)*"?|\`[^\`]*\`?|'(?:\\.|[^'\\\n])')`);
	} else {
		parts.push(String.raw`("(?:[^"\\\n]|\\.)*"?|'(?:\\.|[^'\\\n])')`);
	}
	// 3: numbers
	parts.push(String.raw`(\b(?:0[xX][\da-fA-F_]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?)[a-zA-Z0-9]*\b)`);
	// 4: identifiers
	parts.push(String.raw`([A-Za-z_$][\w$]*!?)`);
	g = {
		regex: new RegExp(parts.join('|'), 'g'),
		keywords: new Set(l.keywords),
		builtins: new Set(l.builtins)
	};
	cache.set(lang, g);
	return g;
}

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const wrap = (kind: Kind, text: string) => `<span class="tok-${kind}">${escapeHtml(text)}</span>`;

export function highlight(code: string, lang: LangId): string {
	const g = grammar(lang);
	let html = '';
	let last = 0;
	g.regex.lastIndex = 0;
	for (let m = g.regex.exec(code); m; m = g.regex.exec(code)) {
		if (m[0] === '') {
			g.regex.lastIndex++;
			continue;
		}
		html += escapeHtml(code.slice(last, m.index));
		last = m.index + m[0].length;
		if (m[1] !== undefined) html += wrap('com', m[1]);
		else if (m[2] !== undefined) html += wrap('str', m[2]);
		else if (m[3] !== undefined) html += wrap('num', m[3]);
		else {
			const word = m[4];
			if (g.keywords.has(word)) html += wrap('kw', word);
			else if (g.builtins.has(word) || word.endsWith('!')) html += wrap('bi', word);
			else if (/^\s*\(/.test(code.slice(last, last + 8))) html += wrap('fn', word);
			else html += escapeHtml(word);
		}
	}
	return html + escapeHtml(code.slice(last));
}
