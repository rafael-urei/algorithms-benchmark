import type { Value } from '#lib/algorithms/types.js';
import { bool, int, intArray, type HarnessPlan } from './common.js';

export const C_PRELUDE = `#include <stdio.h>
#include <stdlib.h>
#include <stdbool.h>
#include <string.h>
#include <limits.h>
#include <math.h>
#include <time.h>
`;

/**
 * C signature conventions (LeetCode style):
 *   int[] param  → int* arr, int arr_len
 *   int[] return → int* f(..., int* out_len)   (set *out_len, return the array)
 */
export function cProgram(userCode: string, plan: HarnessPlan): string {
	const { fn, params, returns, opts } = plan;

	const tests = plan.tests.map((args, t) => {
		const lines: string[] = [];
		const callArgs: string[] = [];
		args.forEach((v: Value, i) => {
			const p = params[i];
			if (p.type === 'int[]') {
				const arr = intArray(v);
				lines.push(`static const int h_d${t}_${i}[] = {${[...arr, 0].join(', ')}};`);
				lines.push(`int* h_a${t}_${i} = h_copy(h_d${t}_${i}, ${arr.length});`);
				callArgs.push(`h_a${t}_${i}`, String(arr.length));
			} else if (p.type === 'bool') {
				callArgs.push(bool(v) ? 'true' : 'false');
			} else {
				callArgs.push(int(v));
			}
		});
		if (returns === 'int[]') {
			lines.push('int h_len = -1;');
			lines.push(`int* h_r = ${fn}(${[...callArgs, '&h_len'].join(', ')});`);
			lines.push(`printf("@@T ${t} "); h_print_arr(h_r, h_len); printf("\\n");`);
		} else if (returns === 'bool') {
			lines.push(`bool h_r = ${fn}(${callArgs.join(', ')});`);
			lines.push(`printf("@@T ${t} %s\\n", h_r ? "true" : "false");`);
		} else {
			lines.push(`long long h_r = (long long)${fn}(${callArgs.join(', ')});`);
			lines.push(`printf("@@T ${t} %lld\\n", h_r);`);
		}
		lines.push('fflush(stdout);');
		return `    {\n${lines.map((l) => '        ' + l).join('\n')}\n    }`;
	});

	const setup: string[] = [];
	const cleanup: string[] = [];
	const refill: string[] = [];
	const callArgs: string[] = [];
	plan.bench.forEach((b, i) => {
		if (b.kind === 'array') {
			setup.push(`int* h_src${i} = h_gen(${b.gen}, h_n, ${b.a});`);
			cleanup.push(`free(h_src${i});`);
			if (b.param.mutable) {
				setup.push(`int* h_w${i} = h_copy(h_src${i}, h_n);`);
				cleanup.push(`free(h_w${i});`);
				refill.push(`memcpy(h_w${i}, h_src${i}, sizeof(int) * (size_t)h_n);`);
				callArgs.push(`h_w${i}`, 'h_n');
			} else {
				callArgs.push(`h_src${i}`, 'h_n');
			}
		} else {
			setup.push(`static const int h_s${i}[] = {${b.values.join(', ')}};`);
			setup.push(`int h_v${i} = h_s${i}[h_si];`);
			callArgs.push(`h_v${i}`);
		}
	});
	let call: string;
	if (returns === 'int[]') {
		call = `{ ${refill.join(' ')} H_BARRIER(); int h_l = 0; int* h_r = ${fn}(${[...callArgs, '&h_l'].join(', ')}); h_sink += h_l + (h_r != NULL); H_BARRIER(); }`;
	} else {
		call = `{ ${refill.join(' ')} H_BARRIER(); h_sink += (long long)${fn}(${callArgs.join(', ')}); H_BARRIER(); }`;
	}

	return `${C_PRELUDE}
${userCode}

/* ---------------- test harness (generated) ---------------- */
#define H_BARRIER() __asm__ __volatile__("" ::: "memory")
static volatile long long h_sink;

static double h_now_ms(void) {
    struct timespec ts;
    clock_gettime(CLOCK_MONOTONIC, &ts);
    return ts.tv_sec * 1e3 + ts.tv_nsec / 1e6;
}

static int* h_copy(const int* src, int n) {
    int* d = (int*)malloc(sizeof(int) * (size_t)(n > 0 ? n : 1));
    if (n > 0) memcpy(d, src, sizeof(int) * (size_t)n);
    return d;
}

static void h_print_arr(const int* a, int n) {
    if (n < 0 || (n > 0 && a == NULL)) { printf("null"); return; }
    putchar('[');
    for (int i = 0; i < n; i++) { if (i) putchar(','); printf("%d", a[i]); }
    putchar(']');
}

static int* h_gen(int kind, int n, int a) {
    int* r = (int*)malloc(sizeof(int) * (size_t)(n > 0 ? n : 1));
    unsigned int s = 12345u + (unsigned int)n;
    for (int i = 0; i < n; i++) {
        if (kind == 0) r[i] = i * a;
        else if (kind == 1) { s ^= s << 13; s ^= s >> 17; s ^= s << 5; r[i] = (int)(s % (unsigned int)a); }
        else r[i] = (int)(((unsigned int)i * 40503u) & (unsigned int)(n - 1));
    }
    return r;
}

int main(void) {
${tests.join('\n')}

    static const int h_sizes[] = {${plan.sizes.join(', ')}};
    const int h_count = ${plan.sizes.length};
    double h_start = h_now_ms();
    for (int h_si = 0; h_si < h_count; h_si++) {
        int h_n = h_sizes[h_si];
${setup.map((l) => '        ' + l).join('\n')}
        double h_t0 = h_now_ms();
        ${call}
        double h_first = h_now_ms() - h_t0;
        if (h_first > ${opts.maxCallMs}) { printf("@@X %d slow\\n", h_n); fflush(stdout); break; }
        double h_per = h_first;
        long long h_reps = 1;
        if (h_first >= ${opts.minMs} && h_first * ${opts.rounds} < ${opts.maxCallMs}) {
            for (int h_round = 1; h_round < ${opts.rounds}; h_round++) {
                h_t0 = h_now_ms();
                ${call}
                double h_p = h_now_ms() - h_t0;
                if (h_p < h_per) h_per = h_p;
            }
        } else if (h_first < ${opts.minMs}) {
            /* Find how many calls fill minMs, then time that many calls a few more times. */
            long long h_batch = 1;
            h_reps = 0;
            h_t0 = h_now_ms();
            for (;;) {
                for (long long h_k = 0; h_k < h_batch; h_k++) ${call}
                h_reps += h_batch;
                h_batch *= 2;
                if (h_now_ms() - h_t0 >= ${opts.minMs}) break;
            }
            h_per = (h_now_ms() - h_t0) / (double)h_reps;
            for (int h_round = 1; h_round < ${opts.rounds}; h_round++) {
                h_t0 = h_now_ms();
                for (long long h_k = 0; h_k < h_reps; h_k++) ${call}
                double h_p = (h_now_ms() - h_t0) / (double)h_reps;
                if (h_p < h_per) h_per = h_p;
            }
        }
        printf("@@B %d %.1f %lld\\n", h_n, h_per * 1e6, h_reps);
        fflush(stdout);
${cleanup.map((l) => '        ' + l).join('\n')}
        if (h_now_ms() - h_start > ${opts.totalMs} && h_si + 1 < h_count) {
            printf("@@X %d budget\\n", h_sizes[h_si + 1]);
            fflush(stdout);
            break;
        }
    }
    printf("@@D\\n");
    fflush(stdout);
    return 0;
}
`;
}
