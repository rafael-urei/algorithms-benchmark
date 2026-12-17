import type { Value } from '#lib/algorithms/types.js';
import { bool, int, intArray, type HarnessPlan } from './common.js';

/** Rust conventions: int → i32, int[] → &[i32] (read-only) or Vec<i32> (mutable). */
export function rustProgram(userCode: string, plan: HarnessPlan): string {
	const { fn, params, opts } = plan;

	const tests = plan.tests.map((args, t) => {
		const lets: string[] = [];
		const callArgs = args.map((v: Value, i) => {
			const p = params[i];
			if (p.type === 'int[]') {
				lets.push(`let h_a${i}: Vec<i32> = vec![${intArray(v).join(', ')}];`);
				return p.mutable ? `h_a${i}.clone()` : `&h_a${i}`;
			}
			return p.type === 'bool' ? String(bool(v)) : `${int(v)}`;
		});
		return `    {
        ${lets.join('\n        ')}
        match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| ${fn}(${callArgs.join(', ')}))) {
            Ok(h_r) => h_out(format!("@@T ${t} {}", h_r.h_fmt())),
            Err(h_e) => h_out(format!("@@E ${t} {}", h_panic_msg(&h_e))),
        }
    }`;
	});

	const setup: string[] = [];
	const callArgs: string[] = [];
	plan.bench.forEach((b, i) => {
		if (b.kind === 'array') {
			setup.push(`let h_src${i} = h_gen(${b.gen}, h_n, ${b.a});`);
			callArgs.push(b.param.mutable ? `h_src${i}.clone()` : `&h_src${i}`);
		} else {
			setup.push(`let h_v${i}: i32 = [${b.values.join(', ')}][h_si];`);
			callArgs.push(`std::hint::black_box(h_v${i})`);
		}
	});

	return `${userCode}

// ---------------- test harness (generated) ----------------
trait HFmt {
    fn h_fmt(&self) -> String;
    fn h_weight(&self) -> i64;
}
impl HFmt for i32 {
    fn h_fmt(&self) -> String { self.to_string() }
    fn h_weight(&self) -> i64 { *self as i64 }
}
impl HFmt for i64 {
    fn h_fmt(&self) -> String { self.to_string() }
    fn h_weight(&self) -> i64 { *self }
}
impl HFmt for usize {
    fn h_fmt(&self) -> String { self.to_string() }
    fn h_weight(&self) -> i64 { *self as i64 }
}
impl HFmt for bool {
    fn h_fmt(&self) -> String { self.to_string() }
    fn h_weight(&self) -> i64 { *self as i64 }
}
impl<T: HFmt> HFmt for Vec<T> {
    fn h_fmt(&self) -> String { format!("[{}]", self.iter().map(|x| x.h_fmt()).collect::<Vec<_>>().join(",")) }
    fn h_weight(&self) -> i64 { self.len() as i64 }
}

fn h_out(s: String) {
    use std::io::Write;
    println!("{}", s);
    let _ = std::io::stdout().flush();
}

fn h_panic_msg(e: &Box<dyn std::any::Any + Send>) -> String {
    if let Some(s) = e.downcast_ref::<&str>() {
        format!("panicked: {}", s)
    } else if let Some(s) = e.downcast_ref::<String>() {
        format!("panicked: {}", s)
    } else {
        "panicked".to_string()
    }
}

fn h_gen(kind: u32, n: usize, a: i64) -> Vec<i32> {
    let mut r = vec![0i32; n];
    let mut s: u32 = 12345u32.wrapping_add(n as u32);
    for i in 0..n {
        r[i] = match kind {
            0 => (i as i64 * a) as i32,
            1 => {
                s ^= s << 13;
                s ^= s >> 17;
                s ^= s << 5;
                (s as i64 % a) as i32
            }
            _ => ((i as u64 * 40503) & (n as u64 - 1)) as i32,
        };
    }
    r
}

fn main() {
    std::panic::set_hook(Box::new(|_| {}));
${tests.join('\n')}

    let h_sizes: [usize; ${plan.sizes.length}] = [${plan.sizes.join(', ')}];
    let h_start = std::time::Instant::now();
    let mut h_sink: i64 = 0;
    for h_si in 0..h_sizes.len() {
        let h_n = h_sizes[h_si];
${setup.map((l) => '        ' + l).join('\n')}
        let mut h_call = || -> Result<(), String> {
            let h_r = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| ${fn}(${callArgs.join(', ')})))
                .map_err(|e| h_panic_msg(&e))?;
            h_sink = h_sink.wrapping_add(std::hint::black_box(h_r).h_weight());
            Ok(())
        };
        let h_t0 = std::time::Instant::now();
        if let Err(e) = h_call() {
            h_out(format!("@@X {} error: {}", h_n, e));
            break;
        }
        let h_first = h_t0.elapsed().as_secs_f64() * 1000.0;
        if h_first > ${opts.maxCallMs}.0 {
            h_out(format!("@@X {} slow", h_n));
            break;
        }
        let mut h_per = h_first;
        let mut h_reps: u64 = 1;
        if h_first >= ${opts.minMs}.0 && h_first * ${opts.rounds}.0 < ${opts.maxCallMs}.0 {
            for _ in 1..${opts.rounds} {
                let h_t2 = std::time::Instant::now();
                let _ = h_call();
                h_per = h_per.min(h_t2.elapsed().as_secs_f64() * 1000.0);
            }
        } else if h_first < ${opts.minMs}.0 {
            // Find how many calls fill minMs, then time that many calls a few more times.
            let mut h_batch: u64 = 1;
            h_reps = 0;
            let h_t1 = std::time::Instant::now();
            loop {
                for _ in 0..h_batch {
                    let _ = h_call();
                }
                h_reps += h_batch;
                h_batch *= 2;
                if h_t1.elapsed().as_secs_f64() * 1000.0 >= ${opts.minMs}.0 {
                    break;
                }
            }
            h_per = h_t1.elapsed().as_secs_f64() * 1000.0 / h_reps as f64;
            for _ in 1..${opts.rounds} {
                let h_t2 = std::time::Instant::now();
                for _ in 0..h_reps {
                    let _ = h_call();
                }
                h_per = h_per.min(h_t2.elapsed().as_secs_f64() * 1000.0 / h_reps as f64);
            }
        }
        h_out(format!("@@B {} {:.1} {}", h_n, h_per * 1e6, h_reps));
        if h_start.elapsed().as_secs_f64() * 1000.0 > ${opts.totalMs}.0 && h_si + 1 < h_sizes.len() {
            h_out(format!("@@X {} budget", h_sizes[h_si + 1]));
            break;
        }
    }
    if h_sink == i64::MIN {
        h_out(String::new());
    }
    h_out("@@D".to_string());
}
`;
}
