import { type HarnessPlan } from './common.js';

/**
 * JavaScript and TypeScript (after the TS has been stripped to JS). The program
 * runs inside a Web Worker where console.log is captured.
 */
export function javascriptProgram(userJs: string, plan: HarnessPlan): string {
	const { fn, opts } = plan;
	const setup = plan.bench.map((b, i) =>
		b.kind === 'array'
			? `      const src${i} = gen(${b.gen}, n, ${b.a});`
			: `      const src${i} = ${JSON.stringify(b.values)}[si];`
	);
	const callArgs = plan.bench
		.map((b, i) => (b.kind === 'array' && b.param.mutable ? `src${i}.slice()` : `src${i}`))
		.join(', ');

	return `${userJs}
;
// ---------------- test harness (generated) ----------------
(() => {
  const log = console.log;
  const emit = (line) => log(line);
  const show = (v) => {
    if (v === undefined) return 'null';
    if (ArrayBuffer.isView(v)) v = Array.from(v);
    return JSON.stringify(v);
  };
  const describe = (e) => (e instanceof Error ? e.name + ': ' + e.message : String(e)).replace(/\\n/g, ' ');
  const tests = ${JSON.stringify(plan.tests)};
  for (let i = 0; i < tests.length; i++) {
    try {
      const args = tests[i].map((a) => (Array.isArray(a) ? a.slice() : a));
      emit('@@T ' + i + ' ' + show(${fn}(...args)));
    } catch (e) {
      emit('@@E ' + i + ' ' + describe(e));
    }
  }

  const gen = (kind, n, a) => {
    const r = new Array(n);
    let s = (12345 + n) >>> 0;
    for (let i = 0; i < n; i++) {
      if (kind === 0) r[i] = i * a;
      else if (kind === 1) {
        s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
        r[i] = s % a;
      } else r[i] = Math.imul(i, 40503) & (n - 1);
    }
    return r;
  };

  // The user's own console output is hidden while timing (it would run thousands of times).
  const quiet = () => {};
  console.log = console.info = console.debug = console.warn = console.error = quiet;

  const sizes = ${JSON.stringify(plan.sizes)};
  const now = () => performance.now();
  const start = now();
  let sink = 0;
  let n = sizes[0];
  try {
    for (let si = 0; si < sizes.length; si++) {
      n = sizes[si];
${setup.join('\n')}
      const call = () => {
        const r = ${fn}(${callArgs});
        sink += Array.isArray(r) ? r.length : r ? 1 : 0;
      };
      let t0 = now();
      call();
      const first = now() - t0;
      if (first > ${opts.maxCallMs}) { emit('@@X ' + n + ' slow'); break; }
      let per = first, reps = 1;
      if (first >= ${opts.minMs} && first * ${opts.rounds} < ${opts.maxCallMs}) {
        for (let round = 1; round < ${opts.rounds}; round++) {
          t0 = now();
          call();
          per = Math.min(per, now() - t0);
        }
      } else if (first < ${opts.minMs}) {
        // Find how many calls fill minMs, then time that many calls a few more times.
        reps = 0; let batch = 1; t0 = now();
        for (;;) {
          for (let k = 0; k < batch; k++) call();
          reps += batch; batch *= 2;
          if (now() - t0 >= ${opts.minMs}) break;
        }
        per = (now() - t0) / reps;
        for (let round = 1; round < ${opts.rounds}; round++) {
          t0 = now();
          for (let k = 0; k < reps; k++) call();
          per = Math.min(per, (now() - t0) / reps);
        }
      }
      emit('@@B ' + n + ' ' + (per * 1e6).toFixed(1) + ' ' + reps);
      if (now() - start > ${opts.totalMs} && si + 1 < sizes.length) { emit('@@X ' + sizes[si + 1] + ' budget'); break; }
    }
  } catch (e) {
    emit('@@X ' + n + ' error: ' + describe(e));
  }
  if (sink === -1) emit('');
  emit('@@D');
})();
`;
}

/** `export function f` → `function f`, since the code runs as a plain script. */
export function stripExports(code: string): string {
	return code.replace(/^(\s*)export\s+(default\s+)?/gm, '$1');
}
