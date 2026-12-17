import type { LangId } from '#lib/languages.js';

/**
 * Value types a problem signature can use. Every harness generator knows how to
 * write literals of these types and how to print them back as JSON.
 * To support a new type (e.g. `string`, `int[][]`, a graph) add it here and teach
 * each generator in `src/lib/runner/harness/*` about it.
 */
export type ValueType = 'int' | 'int[]' | 'bool';
export type Value = number | boolean | number[];

export type BigO = 'O(1)' | 'O(log n)' | 'O(n)' | 'O(n log n)' | 'O(n²)' | 'O(n³)' | 'O(2ⁿ)';

export interface Param {
	name: string;
	type: ValueType;
	/**
	 * The function is allowed to modify this argument (e.g. sort in place).
	 * Compiled languages then take it by value instead of by reference, and the
	 * benchmark gives every call a fresh copy.
	 */
	mutable?: boolean;
}

export interface Signature {
	/** Function name in camelCase. snake_case is derived for Python, C and Rust. */
	name: string;
	params: Param[];
	returns: ValueType;
}

export interface TestCase {
	args: Value[];
	expected: Value;
	label: string;
}

/** How the benchmark builds each argument for an input of size n. */
export type ArgGen =
	/** int[]: 0, step, 2·step, … (sorted, distinct) */
	| { kind: 'sorted'; step?: number }
	/** int[]: n pseudo-random ints in [0, max) */
	| { kind: 'random'; max: number }
	/** int[]: the numbers 0..n-1 in scrambled order (no duplicates). n must be a power of two. */
	| { kind: 'permutation' }
	/** int: computed here from n and written into the program as a literal */
	| { kind: 'scalar'; value: (n: number) => number };

export interface Benchmark {
	/** Input sizes, ascending. Wider ranges give a clearer growth rate. */
	sizes: number[];
	/** One generator per parameter, in order. */
	args: ArgGen[];
}

export interface LintRule {
	/** Tested against the code with comments removed. */
	pattern: RegExp;
	message: string;
	/** Only check these languages (default: all). */
	languages?: LangId[];
}

export interface Chapter {
	number: number;
	title: string;
}

interface CatalogBase {
	slug: string;
	title: string;
	chapter: number;
	/** Target time complexity. */
	bigO: BigO;
	/** One line shown in the catalog. */
	summary: string;
}

/** An algorithm listed in the catalog that has no exercise yet. */
export interface PlannedAlgorithm extends CatalogBase {
	status: 'planned';
}

export interface Problem extends CatalogBase {
	status: 'ready';
	/** Paragraphs. `inline code` in backticks is rendered as code. */
	description: string[];
	spaceO?: string;
	hints: string[];
	/** Shown on the back of the flashcard. */
	keyIdeas: string[];
	signature: Signature;
	/** Exactly three tests. */
	tests: [TestCase, TestCase, TestCase];
	benchmark: Benchmark;
	rules?: LintRule[];
	/** Reference solutions, shown on flashcards and behind the "Solution" button. */
	solutions: Record<LangId, string>;
}

export type CatalogEntry = Problem | PlannedAlgorithm;
