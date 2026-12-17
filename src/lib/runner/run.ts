import type { Problem } from '#lib/algorithms/types.js';
import { getLanguage, type LangId } from '#lib/languages.js';
import type { Settings } from '#lib/storage/db.js';
import { buildProgram, DEFAULT_HARNESS, type HarnessOptions } from './harness/index.js';
import { lint } from './lint.js';
import { buildReport, type ExecOutcome, type RunReport } from './report.js';
import { python, runJavaScript, type LineHandler } from './executors/browser.js';
import { runRemote } from './executors/remote.js';

export interface RunHooks {
	/** Short status text for the UI ("Loading Python…", "Compiling…"). */
	onStatus?: (status: string) => void;
	/** Every output line as it arrives (browser runtimes only). */
	onLine?: LineHandler;
}

/** Timing budgets: the browser can afford more; remote sandboxes kill long runs. */
const BROWSER_HARNESS: HarnessOptions = { ...DEFAULT_HARNESS, minMs: 40, maxCallMs: 1500, totalMs: 5000 };
const REMOTE_HARNESS: HarnessOptions = { ...DEFAULT_HARNESS, minMs: 25, maxCallMs: 1000, totalMs: 2500 };

/** Lint → build the program → run it → judge the tests and the growth rate. */
export async function runSolution(
	problem: Problem,
	lang: LangId,
	code: string,
	settings: Pick<Settings, 'runner' | 'pistonUrl'>,
	hooks: RunHooks = {}
): Promise<RunReport> {
	const started = performance.now();
	const lintErrors = lint(code, lang, problem.rules);
	const remote = getLanguage(lang).runtime === 'remote';
	const opts: HarnessOptions = remote
		? { ...REMOTE_HARNESS, javaMainClass: settings.runner === 'piston' ? 'Main' : 'prog' }
		: BROWSER_HARNESS;
	const program = buildProgram(problem, lang, code, opts);

	let outcome: ExecOutcome;
	if (lang === 'python') {
		if (!python.loaded) hooks.onStatus?.('Loading Python in your browser (first run only)…');
		await python.load().catch(() => {});
		hooks.onStatus?.('Running tests and measuring growth…');
		outcome = await python.run(program, 30_000, hooks.onLine);
	} else if (lang === 'javascript' || lang === 'typescript') {
		hooks.onStatus?.('Running tests and measuring growth…');
		outcome = await runJavaScript(program, lang === 'typescript', 20_000, hooks.onLine);
	} else {
		outcome = await runRemote(lang, program, settings, hooks.onStatus);
	}
	return buildReport(problem, outcome, lintErrors, performance.now() - started);
}

/** Start downloading Pyodide early, e.g. when the user picks Python. */
export function preloadRuntime(lang: LangId): void {
	if (lang === 'python') python.load().catch(() => {});
}
