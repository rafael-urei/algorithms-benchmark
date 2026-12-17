import type { ArgGen, Param, Problem, Value, ValueType } from '#lib/algorithms/types.js';
import { functionName, type LangId } from '#lib/languages.js';

/**
 * Every generated program prints these lines (one per line, flushed):
 *   @@T <i> <json>       result of test i
 *   @@E <i> <message>    test i threw / panicked
 *   @@B <n> <ns> <reps>  benchmark: average nanoseconds per call for input size n
 *   @@X <n> <reason>     benchmark stopped before size n (slow | budget | error: …)
 *   @@D                  finished
 * Anything else on stdout is the user's own output.
 */
export const MARK = { test: '@@T', error: '@@E', bench: '@@B', abort: '@@X', done: '@@D' } as const;

export interface HarnessOptions {
	/** Keep calling the function until at least this many ms have passed, per size. */
	minMs: number;
	/** If a single call takes longer than this, stop the benchmark (too slow). */
	maxCallMs: number;
	/** Stop measuring bigger sizes once the benchmark has run this long. */
	totalMs: number;
	/** Timed rounds per size; the fastest one counts (noise only ever adds time). */
	rounds: number;
	/** Name of the class that holds `main` (Wandbox needs `prog`, Piston `Main`). */
	javaMainClass: string;
}

export const DEFAULT_HARNESS: HarnessOptions = {
	minMs: 30,
	maxCallMs: 1500,
	totalMs: 4000,
	rounds: 3,
	javaMainClass: 'Main'
};

/** Generator kinds as numbers, shared by every language's `gen` helper. */
export const GEN_KIND = { sorted: 0, random: 1, permutation: 2 } as const;

export interface ArrayArg {
	kind: 'array';
	param: Param;
	gen: number;
	/** step for sorted, max for random, unused for permutation */
	a: number;
}

export interface ScalarArg {
	kind: 'scalar';
	param: Param;
	/** One value per benchmark size. */
	values: number[];
}

export type BenchArg = ArrayArg | ScalarArg;

export interface HarnessPlan {
	fn: string;
	params: Param[];
	returns: ValueType;
	tests: Value[][];
	sizes: number[];
	bench: BenchArg[];
	opts: HarnessOptions;
}

export function makePlan(problem: Problem, lang: LangId, opts: HarnessOptions): HarnessPlan {
	const { signature, benchmark } = problem;
	const bench = signature.params.map((param, i): BenchArg => {
		const gen: ArgGen | undefined = benchmark.args[i];
		if (!gen) throw new Error(`${problem.slug}: missing benchmark generator for "${param.name}"`);
		if (gen.kind === 'scalar') {
			if (param.type !== 'int') throw new Error(`${problem.slug}: scalar generator needs an int parameter`);
			return { kind: 'scalar', param, values: benchmark.sizes.map((n) => gen.value(n)) };
		}
		if (param.type !== 'int[]') throw new Error(`${problem.slug}: ${gen.kind} generator needs an int[] parameter`);
		if (gen.kind === 'permutation' && benchmark.sizes.some((n) => (n & (n - 1)) !== 0)) {
			throw new Error(`${problem.slug}: permutation sizes must be powers of two`);
		}
		const a = gen.kind === 'sorted' ? (gen.step ?? 1) : gen.kind === 'random' ? gen.max : 0;
		return { kind: 'array', param, gen: GEN_KIND[gen.kind], a };
	});
	return {
		fn: functionName(signature.name, lang),
		params: signature.params,
		returns: signature.returns,
		tests: problem.tests.map((t) => t.args),
		sizes: benchmark.sizes,
		bench,
		opts
	};
}

/** Formats an integer the way every language accepts it. */
export function int(v: Value): string {
	if (typeof v !== 'number' || !Number.isInteger(v)) throw new Error(`Expected an int, got ${JSON.stringify(v)}`);
	return String(v);
}

export function intArray(v: Value): number[] {
	if (!Array.isArray(v)) throw new Error(`Expected an int[], got ${JSON.stringify(v)}`);
	return v;
}

export function bool(v: Value): boolean {
	if (typeof v !== 'boolean') throw new Error(`Expected a bool, got ${JSON.stringify(v)}`);
	return v;
}

/** Number of significant digits printed for ns timings. */
export const fixed = (ms: number) => ms.toFixed(1);
