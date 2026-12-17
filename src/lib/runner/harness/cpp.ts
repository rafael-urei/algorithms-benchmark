import type { Value } from '#lib/algorithms/types.js';
import { bool, int, intArray, type HarnessPlan } from './common.js';

export const CPP_PRELUDE = `#include <bits/stdc++.h>
using namespace std;
`;

/** C++ conventions: int[] → vector<int> (const& when read-only, by value when mutable). */
export function cppProgram(userCode: string, plan: HarnessPlan): string {
	const { fn, params, opts } = plan;

	const tests = plan.tests.map((args, t) => {
		const lines: string[] = [];
		const callArgs = args.map((v: Value, i) => {
			const p = params[i];
			if (p.type === 'int[]') {
				lines.push(`vector<int> h_a${i} = {${intArray(v).join(', ')}};`);
				return `h_a${i}`;
			}
			return p.type === 'bool' ? (bool(v) ? 'true' : 'false') : int(v);
		});
		return `    try {
${lines.map((l) => '        ' + l).join('\n')}
        auto h_r = ${fn}(${callArgs.join(', ')});
        cout << "@@T ${t} " << h_fmt(h_r) << endl;
    } catch (const exception& h_e) {
        cout << "@@E ${t} " << h_e.what() << endl;
    } catch (...) {
        cout << "@@E ${t} unknown exception" << endl;
    }`;
	});

	const setup: string[] = [];
	const refill: string[] = [];
	const callArgs: string[] = [];
	plan.bench.forEach((b, i) => {
		if (b.kind === 'array') {
			setup.push(`vector<int> h_src${i} = h_gen(${b.gen}, h_n, ${b.a});`);
			if (b.param.mutable) {
				setup.push(`vector<int> h_w${i};`);
				refill.push(`h_w${i} = h_src${i};`);
				callArgs.push(`h_w${i}`);
			} else {
				callArgs.push(`h_src${i}`);
			}
		} else {
			setup.push(`static const int h_s${i}[] = {${b.values.join(', ')}};`);
			setup.push(`int h_v${i} = h_s${i}[h_si];`);
			callArgs.push(`h_v${i}`);
		}
	});
	const call = `{ ${refill.join(' ')} H_BARRIER(); h_sink += h_weight(${fn}(${callArgs.join(', ')})); H_BARRIER(); }`;

	return `${CPP_PRELUDE}
${userCode}

// ---------------- test harness (generated) ----------------
#define H_BARRIER() asm volatile("" ::: "memory")
static volatile long long h_sink;

static double h_now_ms() {
    return chrono::duration<double, milli>(chrono::steady_clock::now().time_since_epoch()).count();
}

static string h_fmt(bool v) { return v ? "true" : "false"; }
template <class T>
static typename enable_if<is_arithmetic<T>::value && !is_same<T, bool>::value, string>::type h_fmt(T v) {
    ostringstream os;
    os << v;
    return os.str();
}
template <class T>
static string h_fmt(const vector<T>& v) {
    string s = "[";
    for (size_t i = 0; i < v.size(); i++) {
        if (i) s += ",";
        s += h_fmt(static_cast<T>(v[i]));
    }
    return s + "]";
}

static long long h_weight(bool v) { return v ? 1 : 0; }
template <class T>
static typename enable_if<is_arithmetic<T>::value && !is_same<T, bool>::value, long long>::type h_weight(T v) {
    return (long long)v;
}
template <class T>
static long long h_weight(const vector<T>& v) { return (long long)v.size(); }

static vector<int> h_gen(int kind, int n, int a) {
    vector<int> r(n);
    unsigned int s = 12345u + (unsigned int)n;
    for (int i = 0; i < n; i++) {
        if (kind == 0) r[i] = i * a;
        else if (kind == 1) { s ^= s << 13; s ^= s >> 17; s ^= s << 5; r[i] = (int)(s % (unsigned int)a); }
        else r[i] = (int)(((unsigned int)i * 40503u) & (unsigned int)(n - 1));
    }
    return r;
}

int main() {
${tests.join('\n')}

    static const int h_sizes[] = {${plan.sizes.join(', ')}};
    const int h_count = ${plan.sizes.length};
    double h_start = h_now_ms();
    int h_n = h_sizes[0];
    try {
        for (int h_si = 0; h_si < h_count; h_si++) {
            h_n = h_sizes[h_si];
${setup.map((l) => '            ' + l).join('\n')}
            double h_t0 = h_now_ms();
            ${call}
            double h_first = h_now_ms() - h_t0;
            if (h_first > ${opts.maxCallMs}) { cout << "@@X " << h_n << " slow" << endl; break; }
            double h_per = h_first;
            long long h_reps = 1;
            if (h_first >= ${opts.minMs} && h_first * ${opts.rounds} < ${opts.maxCallMs}) {
                for (int h_round = 1; h_round < ${opts.rounds}; h_round++) {
                    h_t0 = h_now_ms();
                    ${call}
                    h_per = min(h_per, h_now_ms() - h_t0);
                }
            } else if (h_first < ${opts.minMs}) {
                // Find how many calls fill minMs, then time that many calls a few more times.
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
                    h_per = min(h_per, (h_now_ms() - h_t0) / (double)h_reps);
                }
            }
            printf("@@B %d %.1f %lld\\n", h_n, h_per * 1e6, h_reps);
            fflush(stdout);
            if (h_now_ms() - h_start > ${opts.totalMs} && h_si + 1 < h_count) {
                cout << "@@X " << h_sizes[h_si + 1] << " budget" << endl;
                break;
            }
        }
    } catch (const exception& h_e) {
        cout << "@@X " << h_n << " error: " << h_e.what() << endl;
    }
    cout << "@@D" << endl;
    return 0;
}
`;
}
