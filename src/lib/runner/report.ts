import type { Problem, Value } from '#lib/algorithms/types.js';
import { judgeComplexity, type BenchPoint, type ComplexityVerdict } from './complexity.js';
import { MARK } from './harness/index.js';

export interface ParsedOutput {
	tests: Map<number, { ok: true; raw: string; value: unknown } | { ok: false; error: string }>;
	bench: BenchPoint[];
	stoppedAt?: { n: number; reason: string };
	done: boolean;
	/** Lines the user printed themselves. */
	userOutput: string;
}

export function parseOutput(stdout: string): ParsedOutput {
	const parsed: ParsedOutput = { tests: new Map(), bench: [], done: false, userOutput: '' };
	const user: string[] = [];
	for (const line of stdout.split(/\r?\n/)) {
		const [mark, a, ...rest] = line.split(' ');
		const tail = rest.join(' ');
		switch (mark) {
			case MARK.test: {
				let value: unknown;
				try {
					value = JSON.parse(tail);
				} catch {
					value = tail;
				}
				parsed.tests.set(Number(a), { ok: true, raw: tail, value });
				break;
			}
			case MARK.error:
				parsed.tests.set(Number(a), { ok: false, error: tail || 'error' });
				break;
			case MARK.bench:
				parsed.bench.push({ n: Number(a), ns: Number(rest[0]), reps: Number(rest[1]) });
				break;
			case MARK.abort:
				parsed.stoppedAt = { n: Number(a), reason: tail };
				break;
			case MARK.done:
				parsed.done = true;
				break;
			default:
				user.push(line);
		}
	}
	// Prints inside the function can run thousands of times during timing; keep the start.
	const MAX_LINES = 200;
	const kept = user.length > MAX_LINES ? [...user.slice(0, MAX_LINES), `… ${user.length - MAX_LINES} more lines hidden`] : user;
	parsed.userOutput = kept.join('\n').trim();
	return parsed;
}

export function sameValue(a: unknown, b: unknown): boolean {
	if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => sameValue(x, b[i]));
	return a === b;
}

export interface TestResult {
	label: string;
	args: Value[];
	expected: Value;
	passed: boolean;
	actual?: string;
	error?: string;
}

export type FailurePhase = 'rules' | 'compile' | 'runtime' | 'timeout' | 'network';

export interface RunReport {
	accepted: boolean;
	phase?: FailurePhase;
	message?: string;
	lint: string[];
	tests: TestResult[];
	complexity?: ComplexityVerdict;
	stdout: string;
	stderr: string;
	compileOutput?: string;
	runner: string;
	durationMs: number;
}

export interface ExecOutcome {
	stdout: string;
	stderr: string;
	compileOutput?: string;
	compileFailed?: boolean;
	timedOut?: boolean;
	exitCode?: number | null;
	signal?: string;
	runner: string;
	/** A failure before the program ran (network, service busy). */
	infraError?: string;
}

export function buildReport(problem: Problem, outcome: ExecOutcome, lintErrors: string[], durationMs: number): RunReport {
	const base = {
		lint: lintErrors,
		stderr: outcome.stderr.trim(),
		compileOutput: outcome.compileOutput?.trim() || undefined,
		runner: outcome.runner,
		durationMs
	};
	const emptyTests = problem.tests.map((t) => ({ label: t.label, args: t.args, expected: t.expected, passed: false }));

	if (outcome.infraError) {
		return { ...base, accepted: false, phase: 'network', message: outcome.infraError, tests: emptyTests, stdout: '' };
	}
	if (outcome.compileFailed) {
		return { ...base, accepted: false, phase: 'compile', message: 'Compilation failed.', tests: emptyTests, stdout: outcome.stdout };
	}

	const parsed = parseOutput(outcome.stdout);
	const tests: TestResult[] = problem.tests.map((t, i) => {
		const r = parsed.tests.get(i);
		const common = { label: t.label, args: t.args, expected: t.expected };
		if (!r) return { ...common, passed: false, error: 'No result: the program crashed or ran out of time before this test.' };
		if (!r.ok) return { ...common, passed: false, error: r.error };
		return { ...common, passed: sameValue(r.value, t.expected), actual: r.raw };
	});

	const testsPassed = tests.every((t) => t.passed);
	const complexity =
		parsed.bench.length > 0 || parsed.stoppedAt
			? judgeComplexity(problem.bigO, parsed.bench, parsed.stoppedAt, problem.benchmark.sizes.length)
			: undefined;

	let phase: FailurePhase | undefined;
	let message: string | undefined;
	if (outcome.timedOut) {
		phase = 'timeout';
		message = 'Time limit exceeded. Is there an infinite loop?';
	} else if (!parsed.done && (outcome.signal || (outcome.exitCode ?? 0) !== 0 || parsed.tests.size < problem.tests.length)) {
		phase = 'runtime';
		message = outcome.signal ? `The program crashed (${outcome.signal}).` : 'The program crashed.';
	} else if (lintErrors.length) {
		phase = 'rules';
	}

	const accepted = testsPassed && !!complexity?.passed && lintErrors.length === 0 && !phase;
	return { ...base, accepted, phase, message, tests, complexity, stdout: parsed.userOutput };
}
