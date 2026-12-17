import type { Value, ValueType } from '#lib/algorithms/types.js';
import { bool, int, intArray, type HarnessPlan } from './common.js';

const FMT: Record<ValueType, string> = { int: 'h_fmtInt', bool: 'h_fmtBool', 'int[]': 'h_fmtArr' };
const WEIGHT: Record<ValueType, string> = { int: 'h_wInt', bool: 'h_wBool', 'int[]': 'h_wArr' };

/**
 * Go is strict about imports and unused names, so the harness imports its
 * packages under private aliases right after `package main`.
 */
export function goProgram(userCode: string, plan: HarnessPlan): string {
	const { fn, params, returns, opts } = plan;
	const harnessImports = 'import (\n\th_fmt "fmt"\n\th_time "time"\n)';
	const pkg = /^\s*package\s+main\s*$/m;
	const code = pkg.test(userCode)
		? userCode.replace(pkg, (m) => `${m.trim()}\n\n${harnessImports}\n`)
		: `package main\n\n${harnessImports}\n\n${userCode}`;

	const tests = plan.tests.map((args, t) => {
		const callArgs = args.map((v: Value, i) => {
			const p = params[i];
			if (p.type === 'int[]') return `[]int{${intArray(v).join(', ')}}`;
			return p.type === 'bool' ? String(bool(v)) : int(v);
		});
		return `func h_test${t}() {
	defer func() {
		if e := recover(); e != nil {
			h_fmt.Printf("@@E ${t} %v\\n", e)
		}
	}()
	h_fmt.Printf("@@T ${t} %s\\n", ${FMT[returns]}(${fn}(${callArgs.join(', ')})))
}`;
	});

	const setup: string[] = [];
	const refill: string[] = [];
	const callArgs: string[] = [];
	plan.bench.forEach((b, i) => {
		if (b.kind === 'array') {
			setup.push(`h_src${i} := h_gen(${b.gen}, h_n, ${b.a})`);
			if (b.param.mutable) {
				setup.push(`h_w${i} := make([]int, h_n)`);
				refill.push(`copy(h_w${i}, h_src${i})`);
				callArgs.push(`h_w${i}`);
			} else {
				callArgs.push(`h_src${i}`);
			}
		} else {
			setup.push(`h_v${i} := []int{${b.values.join(', ')}}[h_si]`);
			callArgs.push(`h_v${i}`);
		}
	});

	return `${code}

// ---------------- test harness (generated) ----------------
var h_sink int64

func h_fmtInt(v int) string { return h_fmt.Sprint(v) }
func h_fmtBool(v bool) string {
	if v {
		return "true"
	}
	return "false"
}
func h_fmtArr(v []int) string {
	s := "["
	for i, x := range v {
		if i > 0 {
			s += ","
		}
		s += h_fmt.Sprint(x)
	}
	return s + "]"
}
func h_wInt(v int) int64 { return int64(v) }
func h_wBool(v bool) int64 {
	if v {
		return 1
	}
	return 0
}
func h_wArr(v []int) int64 { return int64(len(v)) }

func h_gen(kind int, n int, a int) []int {
	r := make([]int, n)
	s := uint32(12345 + n)
	for i := 0; i < n; i++ {
		switch kind {
		case 0:
			r[i] = i * a
		case 1:
			s ^= s << 13
			s ^= s >> 17
			s ^= s << 5
			r[i] = int(s % uint32(a))
		default:
			r[i] = (i * 40503) & (n - 1)
		}
	}
	return r
}

func h_ms(t h_time.Time) float64 { return float64(h_time.Since(t).Nanoseconds()) / 1e6 }

${tests.join('\n\n')}

func h_bench() {
	h_sizes := []int{${plan.sizes.join(', ')}}
	h_start := h_time.Now()
	h_n := h_sizes[0]
	defer func() {
		if e := recover(); e != nil {
			h_fmt.Printf("@@X %d error: %v\\n", h_n, e)
		}
	}()
	for h_si := 0; h_si < len(h_sizes); h_si++ {
		h_n = h_sizes[h_si]
${setup.map((l) => '\t\t' + l).join('\n')}
		h_call := func() {
			${refill.join('\n\t\t\t')}
			h_sink += ${WEIGHT[returns]}(${fn}(${callArgs.join(', ')}))
		}
		h_t0 := h_time.Now()
		h_call()
		h_first := h_ms(h_t0)
		if h_first > ${opts.maxCallMs} {
			h_fmt.Printf("@@X %d slow\\n", h_n)
			return
		}
		h_per, h_reps := h_first, 1
		if h_first >= ${opts.minMs} && h_first*${opts.rounds} < ${opts.maxCallMs} {
			for h_round := 1; h_round < ${opts.rounds}; h_round++ {
				h_t0 = h_time.Now()
				h_call()
				if h_p := h_ms(h_t0); h_p < h_per {
					h_per = h_p
				}
			}
		} else if h_first < ${opts.minMs} {
			// Find how many calls fill minMs, then time that many calls a few more times.
			h_batch := 1
			h_reps = 0
			h_t0 = h_time.Now()
			for {
				for h_k := 0; h_k < h_batch; h_k++ {
					h_call()
				}
				h_reps += h_batch
				h_batch *= 2
				if h_ms(h_t0) >= ${opts.minMs} {
					break
				}
			}
			h_per = h_ms(h_t0) / float64(h_reps)
			for h_round := 1; h_round < ${opts.rounds}; h_round++ {
				h_t0 = h_time.Now()
				for h_k := 0; h_k < h_reps; h_k++ {
					h_call()
				}
				if h_p := h_ms(h_t0) / float64(h_reps); h_p < h_per {
					h_per = h_p
				}
			}
		}
		h_fmt.Printf("@@B %d %.1f %d\\n", h_n, h_per*1e6, h_reps)
		if h_ms(h_start) > ${opts.totalMs} && h_si+1 < len(h_sizes) {
			h_fmt.Printf("@@X %d budget\\n", h_sizes[h_si+1])
			return
		}
	}
}

func main() {
${plan.tests.map((_, t) => `\th_test${t}()`).join('\n')}
	h_bench()
	h_fmt.Println("@@D")
}
`;
}
