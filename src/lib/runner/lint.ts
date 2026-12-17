import type { LintRule } from '#lib/algorithms/types.js';
import type { LangId } from '#lib/languages.js';

/** Removes comments and string literals so rules don't match prose. Approximate on purpose. */
export function stripCommentsAndStrings(code: string, lang: LangId): string {
	let out = code;
	if (lang === 'python') {
		out = out.replace(/("""[\s\S]*?"""|'''[\s\S]*?''')/g, '""');
		out = out.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, '""');
		out = out.replace(/#.*$/gm, '');
		return out;
	}
	out = out.replace(/\/\*[\s\S]*?\*\//g, ' ');
	out = out.replace(/"(?:[^"\\\n]|\\.)*"/g, '""');
	if (lang === 'javascript' || lang === 'typescript') {
		out = out.replace(/'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/g, '""');
	} else if (lang !== 'rust') {
		out = out.replace(/'(?:\\.|[^'\\\n])'/g, "' '");
	}
	out = out.replace(/\/\/.*$/gm, '');
	return out;
}

export function lint(code: string, lang: LangId, rules: LintRule[] = []): string[] {
	const clean = stripCommentsAndStrings(code, lang);
	return rules
		.filter((r) => !r.languages || r.languages.includes(lang))
		.filter((r) => r.pattern.test(clean))
		.map((r) => r.message);
}
