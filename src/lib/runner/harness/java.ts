import type { Value } from '#lib/algorithms/types.js';
import { bool, int, intArray, type HarnessPlan } from './common.js';

const IMPORT_RE = /^\s*import\s+(static\s+)?[\w.]+(\.\*)?\s*;\s*$/gm;

/**
 * The user writes `class Solution { static ... }`. Java wants imports first and
 * (for single-file runners) the class with `main` first, so imports are hoisted.
 */
export function javaProgram(userCode: string, plan: HarnessPlan): string {
	const { fn, params, opts } = plan;
	const imports = userCode.match(IMPORT_RE)?.map((l) => l.trim()) ?? [];
	const body = userCode
		.replace(IMPORT_RE, '')
		// Only the class with main may be public (and the file name is fixed by the runner).
		.replace(/^(\s*)public\s+((?:final\s+|abstract\s+)*)class\s/gm, '$1$2class ');

	const tests = plan.tests.map((args, t) => {
		const callArgs = args.map((v: Value, i) => {
			const p = params[i];
			if (p.type === 'int[]') return `new int[]{${intArray(v).join(', ')}}`;
			return p.type === 'bool' ? String(bool(v)) : int(v);
		});
		return `        try {
            var h_r = Solution.${fn}(${callArgs.join(', ')});
            h_out("@@T ${t} " + h_fmt(h_r));
        } catch (Throwable h_e) {
            h_out("@@E ${t} " + String.valueOf(h_e).replace('\\n', ' '));
        }`;
	});

	const setup: string[] = [];
	const refill: string[] = [];
	const callArgs: string[] = [];
	plan.bench.forEach((b, i) => {
		if (b.kind === 'array') {
			setup.push(`int[] h_src${i} = h_gen(${b.gen}, h_n, ${b.a});`);
			if (b.param.mutable) {
				setup.push(`int[] h_w${i} = new int[h_n];`);
				refill.push(`System.arraycopy(h_src${i}, 0, h_w${i}, 0, h_n);`);
				callArgs.push(`h_w${i}`);
			} else {
				callArgs.push(`h_src${i}`);
			}
		} else {
			setup.push(`int h_v${i} = new int[]{${b.values.join(', ')}}[h_si];`);
			callArgs.push(`h_v${i}`);
		}
	});
	const call = `{ ${refill.join(' ')} h_sink += h_weight(Solution.${fn}(${callArgs.join(', ')})); }`;

	return `import java.util.*;
import java.util.function.*;
${[...new Set(imports)].join('\n')}

class ${opts.javaMainClass} {
    static volatile long h_sink;

    static final java.io.PrintStream h_real = System.out;

    static void h_out(String s) {
        h_real.println(s);
        h_real.flush();
    }

    static String h_fmt(int v) { return Integer.toString(v); }
    static String h_fmt(long v) { return Long.toString(v); }
    static String h_fmt(boolean v) { return v ? "true" : "false"; }
    static String h_fmt(int[] v) {
        if (v == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < v.length; i++) {
            if (i > 0) sb.append(',');
            sb.append(v[i]);
        }
        return sb.append(']').toString();
    }
    static String h_fmt(List<Integer> v) {
        if (v == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < v.size(); i++) {
            if (i > 0) sb.append(',');
            sb.append(v.get(i));
        }
        return sb.append(']').toString();
    }

    static long h_weight(int v) { return v; }
    static long h_weight(long v) { return v; }
    static long h_weight(boolean v) { return v ? 1 : 0; }
    static long h_weight(int[] v) { return v == null ? 0 : v.length; }
    static long h_weight(List<Integer> v) { return v == null ? 0 : v.size(); }

    static int[] h_gen(int kind, int n, int a) {
        int[] r = new int[n];
        int s = 12345 + n;
        for (int i = 0; i < n; i++) {
            if (kind == 0) r[i] = i * a;
            else if (kind == 1) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; r[i] = (int) Integer.remainderUnsigned(s, a); }
            else r[i] = (int) (((long) i * 40503L) & (n - 1));
        }
        return r;
    }

    static double h_now() { return System.nanoTime() / 1e6; }

    public static void main(String[] h_args) {
${tests.join('\n')}

        // The user's own prints are hidden while timing (they would run thousands of times).
        System.setOut(new java.io.PrintStream(java.io.OutputStream.nullOutputStream()));
        int[] h_sizes = {${plan.sizes.join(', ')}};
        double h_start = h_now();
        int h_n = h_sizes[0];
        try {
            for (int h_si = 0; h_si < h_sizes.length; h_si++) {
                h_n = h_sizes[h_si];
${setup.map((l) => '                ' + l).join('\n')}
                double h_t0 = h_now();
                ${call}
                double h_first = h_now() - h_t0;
                if (h_first > ${opts.maxCallMs}) { h_out("@@X " + h_n + " slow"); break; }
                double h_per = h_first;
                long h_reps = 1;
                if (h_first >= ${opts.minMs} && h_first * ${opts.rounds} < ${opts.maxCallMs}) {
                    for (int h_round = 1; h_round < ${opts.rounds}; h_round++) {
                        h_t0 = h_now();
                        ${call}
                        h_per = Math.min(h_per, h_now() - h_t0);
                    }
                } else if (h_first < ${opts.minMs}) {
                    // Find how many calls fill minMs, then time that many calls a few more times.
                    long h_batch = 1;
                    h_reps = 0;
                    h_t0 = h_now();
                    for (;;) {
                        for (long h_k = 0; h_k < h_batch; h_k++) ${call}
                        h_reps += h_batch;
                        h_batch *= 2;
                        if (h_now() - h_t0 >= ${opts.minMs}) break;
                    }
                    h_per = (h_now() - h_t0) / h_reps;
                    for (int h_round = 1; h_round < ${opts.rounds}; h_round++) {
                        h_t0 = h_now();
                        for (long h_k = 0; h_k < h_reps; h_k++) ${call}
                        h_per = Math.min(h_per, (h_now() - h_t0) / h_reps);
                    }
                }
                h_out(String.format(Locale.ROOT, "@@B %d %.1f %d", h_n, h_per * 1e6, h_reps));
                if (h_now() - h_start > ${opts.totalMs} && h_si + 1 < h_sizes.length) {
                    h_out("@@X " + h_sizes[h_si + 1] + " budget");
                    break;
                }
            }
        } catch (Throwable h_e) {
            h_out("@@X " + h_n + " error: " + String.valueOf(h_e).replace('\\n', ' '));
        }
        h_out("@@D");
    }
}

${body.trim()}
`;
}
