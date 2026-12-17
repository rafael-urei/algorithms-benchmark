import type { Problem } from '#lib/algorithms/types.js';
import type { LangId } from '#lib/languages.js';
import { makePlan, type HarnessOptions } from './common.js';
import { pythonProgram } from './python.js';
import { javascriptProgram, stripExports } from './javascript.js';
import { cProgram } from './c.js';
import { cppProgram } from './cpp.js';
import { javaProgram } from './java.js';
import { goProgram } from './go.js';
import { rustProgram } from './rust.js';

export { DEFAULT_HARNESS, MARK, type HarnessOptions } from './common.js';

/**
 * Combines the user's code with a generated `main` that runs the three tests and
 * the growth benchmark, printing results with the @@ protocol.
 * For TypeScript, pass code that has already been transpiled to JavaScript.
 */
export function buildProgram(problem: Problem, lang: LangId, userCode: string, opts: HarnessOptions): string {
	const plan = makePlan(problem, lang, opts);
	switch (lang) {
		case 'python':
			return pythonProgram(userCode, plan);
		case 'javascript':
		case 'typescript':
			return javascriptProgram(stripExports(userCode), plan);
		case 'c':
			return cProgram(userCode, plan);
		case 'cpp':
			return cppProgram(userCode, plan);
		case 'java':
			return javaProgram(userCode, plan);
		case 'go':
			return goProgram(userCode, plan);
		case 'rust':
			return rustProgram(userCode, plan);
	}
}
