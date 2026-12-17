import { describe, expect, it } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CATALOG, PROBLEMS } from '#lib/algorithms/catalog.js';
import { LANG_IDS } from '#lib/languages.js';
import { buildProgram, DEFAULT_HARNESS } from './harness/index.js';
import { buildReport, parseOutput } from './report.js';
import { describeSlope, growthSlope, judgeComplexity } from './complexity.js';
import { lint } from './lint.js';
import { starterCode } from './starter.js';

const FAST = { ...DEFAULT_HARNESS, minMs: 5, maxCallMs: 500, totalMs: 1500 };
/** Same budgets the app uses for remote compilers (see run.ts). */
const REMOTE = { ...DEFAULT_HARNESS, minMs: 25, maxCallMs: 1000, totalMs: 2500, javaMainClass: 'prog' };

function runJs(program: string): string {
	const lines: string[] = [];
	const fakeConsole = { log: (...a: unknown[]) => lines.push(a.join(' ')), error: () => {} };
	new Function('console', 'performance', program)(fakeConsole, performance);
	return lines.join('\n');
}

describe('catalog', () => {
	it('has unique slugs and three tests per problem', () => {
		const slugs = CATALOG.map((e) => e.slug);
		expect(new Set(slugs).size).toBe(slugs.length);
		for (const p of PROBLEMS) expect(p.tests).toHaveLength(3);
	});

	it('builds a program and a starter for every problem and language', () => {
		const dump = process.env.DUMP_DIR;
		for (const p of PROBLEMS) {
			for (const lang of LANG_IDS) {
				const program = buildProgram(p, lang, p.solutions[lang], REMOTE);
				expect(program).toContain('@@D');
				expect(starterCode(p, lang).length).toBeGreaterThan(10);
				if (dump) {
					mkdirSync(join(dump, p.slug), { recursive: true });
					writeFileSync(join(dump, p.slug, `${lang}.txt`), program);
					writeFileSync(join(dump, p.slug, `${lang}.starter.txt`), buildProgram(p, lang, starterCode(p, lang), REMOTE));
				}
			}
		}
	});

	it('reference solutions follow their own rules', () => {
		for (const p of PROBLEMS) {
			for (const lang of LANG_IDS) expect(lint(p.solutions[lang], lang, p.rules), `${p.slug}/${lang}`).toEqual([]);
		}
	});
});

describe('JavaScript reference solutions', () => {
	for (const p of PROBLEMS) {
		it(`${p.slug} passes tests and the Big O check`, () => {
			const out = runJs(buildProgram(p, 'javascript', p.solutions.javascript, FAST));
			const report = buildReport(p, { stdout: out, stderr: '', runner: 'node', exitCode: 0 }, [], 0);
			expect(report.tests.map((t) => t.passed)).toEqual([true, true, true]);
			expect(report.complexity?.passed, JSON.stringify(report.complexity)).toBe(true);
			expect(report.accepted).toBe(true);
		});
	}

	it('rejects a linear search for binary search', () => {
		const p = PROBLEMS.find((x) => x.slug === 'binary-search')!;
		const linear = `function binarySearch(arr, target) { for (let i = 0; i < arr.length; i++) if (arr[i] === target) return i; return -1; }`;
		const report = buildReport(p, { stdout: runJs(buildProgram(p, 'javascript', linear, FAST)), stderr: '', runner: 'node' }, [], 0);
		expect(report.tests.every((t) => t.passed)).toBe(true);
		expect(report.complexity?.passed).toBe(false);
		expect(report.complexity?.slope).toBeGreaterThan(0.7);
	});

	it('rejects selection sort for quicksort', () => {
		const p = PROBLEMS.find((x) => x.slug === 'quicksort')!;
		const slow = p.solutions.javascript.replace('function quicksort', 'function unused') + '\n' + PROBLEMS.find((x) => x.slug === 'selection-sort')!.solutions.javascript.replace('selectionSort', 'quicksort');
		const report = buildReport(p, { stdout: runJs(buildProgram(p, 'javascript', slow, FAST)), stderr: '', runner: 'node' }, [], 0);
		expect(report.complexity?.passed).toBe(false);
	});

	it('keeps prints from the tests but hides them during timing', () => {
		const p = PROBLEMS.find((x) => x.slug === 'binary-search')!;
		const noisy = p.solutions.javascript.replace('let low = 0;', "console.log('called'); let low = 0;");
		const report = buildReport(p, { stdout: runJs(buildProgram(p, 'javascript', noisy, FAST)), stderr: '', runner: 'node' }, [], 0);
		expect(report.stdout.split('\n')).toEqual(['called', 'called', 'called']);
		expect(report.accepted).toBe(true);
	});

	it('reports a wrong answer and a thrown error', () => {
		const p = PROBLEMS.find((x) => x.slug === 'recursive-sum')!;
		const code = `function recursiveSum(arr) { if (arr.length === 0) throw new Error('boom'); return 1; }`;
		const report = buildReport(p, { stdout: runJs(buildProgram(p, 'javascript', code, FAST)), stderr: '', runner: 'node' }, [], 0);
		expect(report.tests[0]).toMatchObject({ passed: false, actual: '1' });
		expect(report.tests[1].error).toContain('boom');
		expect(report.accepted).toBe(false);
	});
});

describe('complexity', () => {
	const pts = (f: (n: number) => number) => [1e3, 2e3, 4e3, 8e3, 16e3].map((n) => ({ n, ns: f(n), reps: 1 }));
	it('fits growth exponents', () => {
		expect(growthSlope(pts((n) => 5 * Math.log2(n)))!).toBeLessThan(0.3);
		expect(growthSlope(pts((n) => 3 * n))!).toBeCloseTo(1, 5);
		expect(growthSlope(pts((n) => n * n))!).toBeCloseTo(2, 5);
		expect(describeSlope(2)).toBe('O(n²)');
	});
	it('fails when too slow to measure', () => {
		expect(judgeComplexity('O(n)', [], { n: 1000, reason: 'slow' }).passed).toBe(false);
	});
	it('parses protocol lines and keeps user output', () => {
		const parsed = parseOutput('hello\n@@T 0 [1,2]\n@@E 1 boom\n@@B 100 12.5 40\n@@X 200 budget\n@@D');
		expect(parsed.userOutput).toBe('hello');
		expect(parsed.tests.get(0)).toMatchObject({ ok: true, value: [1, 2] });
		expect(parsed.bench).toEqual([{ n: 100, ns: 12.5, reps: 40 }]);
		expect(parsed.stoppedAt).toEqual({ n: 200, reason: 'budget' });
	});
});

describe('lint', () => {
	it('ignores comments and catches built-in sort', () => {
		expect(lint('# sorted(x) is not used\nreturn arr', 'python', PROBLEMS[1].rules)).toEqual([]);
		expect(lint('return sorted(arr)', 'python', PROBLEMS[1].rules)).toHaveLength(1);
	});
});
