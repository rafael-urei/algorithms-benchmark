import type { Value, ValueType } from '#lib/algorithms/types.js';
import { type HarnessPlan } from './common.js';

function literal(v: Value, type: ValueType): string {
	if (type === 'bool') return v ? 'True' : 'False';
	return JSON.stringify(v);
}

export function pythonProgram(userCode: string, plan: HarnessPlan): string {
	const { fn, params, opts } = plan;
	const tests = plan.tests.map((args) => `    [${args.map((a, i) => literal(a, params[i].type)).join(', ')}],`);
	// Fresh copies of lists so one test can't change the next one's input.
	const copyArgs = params.map((p, i) => (p.type === 'int[]' ? `list(__a[${i}])` : `__a[${i}]`)).join(', ');

	const pad = ' '.repeat(12);
	const setup = plan.bench.map((b, i) =>
		b.kind === 'array'
			? `${pad}__src${i} = __gen(${b.gen}, __n, ${b.a})`
			: `${pad}__src${i} = ${JSON.stringify(b.values)}[__si]`
	);
	const callArgs = plan.bench
		.map((b, i) => (b.kind === 'array' && b.param.mutable ? `__src${i}[:]` : `__src${i}`))
		.join(', ');

	return `${userCode}


# ---------------- test harness (generated) ----------------
import json as __json, time as __time, sys as __sys, random as __random
__sys.setrecursionlimit(20000)

__stdout = __sys.stdout

def __emit(line):
    __stdout.write(line + "\\n")
    __stdout.flush()

class __Quiet:
    def write(self, s):
        return len(s)
    def flush(self):
        pass

def __show(v):
    if isinstance(v, tuple):
        v = list(v)
    return __json.dumps(v, separators=(",", ":"))

for __i, __a in enumerate([
${tests.join('\n')}
]):
    try:
        __emit("@@T %d %s" % (__i, __show(${fn}(${copyArgs}))))
    except BaseException as __e:
        __emit("@@E %d %s: %s" % (__i, type(__e).__name__, str(__e).replace("\\n", " ")))

def __gen(kind, n, a):
    if kind == 0:
        return list(range(0, n * a, a))
    if kind == 1:
        r = __random.Random(12345 + n)
        return [int(r.random() * a) for _ in range(n)]
    return [(i * 40503) & (n - 1) for i in range(n)]

def __bench():
    # The user's own prints are hidden while timing (they would run thousands of times).
    __sys.stdout = __Quiet()
    __now = __time.perf_counter
    __sizes = ${JSON.stringify(plan.sizes)}
    __start = __now()
    __n = __sizes[0]
    try:
        for __si, __n in enumerate(__sizes):
${setup.join('\n')}
            __call = lambda: ${fn}(${callArgs})
            __t0 = __now()
            __call()
            __first = (__now() - __t0) * 1000
            if __first > ${opts.maxCallMs}:
                __emit("@@X %d slow" % __n)
                return
            if __first >= ${opts.minMs}:
                __per, __reps = __first, 1
                if __first * ${opts.rounds} < ${opts.maxCallMs}:
                    for _ in range(${opts.rounds - 1}):
                        __t0 = __now()
                        __call()
                        __per = min(__per, (__now() - __t0) * 1000)
            else:
                # Find how many calls fill minMs, then time that many calls a few more times.
                __reps, __batch, __t0 = 0, 1, __now()
                while True:
                    for _ in range(__batch):
                        __call()
                    __reps += __batch
                    __batch *= 2
                    __el = (__now() - __t0) * 1000
                    if __el >= ${opts.minMs}:
                        break
                __per = __el / __reps
                for _ in range(${opts.rounds - 1}):
                    __t0 = __now()
                    for _ in range(__reps):
                        __call()
                    __per = min(__per, (__now() - __t0) * 1000 / __reps)
            __emit("@@B %d %.1f %d" % (__n, __per * 1e6, __reps))
            if (__now() - __start) * 1000 > ${opts.totalMs} and __si + 1 < len(__sizes):
                __emit("@@X %d budget" % __sizes[__si + 1])
                return
    except BaseException as __e:
        __emit("@@X %d error: %s: %s" % (__n, type(__e).__name__, str(__e).replace("\\n", " ")))

__bench()
__sys.stdout = __stdout
__emit("@@D")
`;
}
