# Algorithm Drills

Practice the algorithms from *Grokking Algorithms* (Aditya Bhargava, 2nd edition) by writing them yourself.
An exercise is **accepted** when your code:

1. passes its **three tests**, and
2. **grows no faster than the target Big O** (measured by timing it on bigger and bigger inputs), and
3. follows the exercise's rules (e.g. no built-in `sort` in a sorting exercise).

Everything you type is saved in your browser (IndexedDB): drafts per exercise and language, accepted
solutions, attempts, flashcard progress and settings. There is no backend and no account.

Languages: **Python, JavaScript, TypeScript** (run in the browser) and **C, C++, Java, Go, Rust**
(compiled by an online sandbox).

## Run it

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (harness, Big O fitting, editor commands)
npm run check      # type check
npm run build      # static site in build/
```

The build is a fully static site (`@sveltejs/adapter-static`), so it can be deployed to Vercel, Netlify,
GitHub Pages or any static host. On Vercel, import the repo and keep the defaults.

## How it works

```
src/lib/
  algorithms/
    types.ts              Problem, Signature, TestCase, Benchmark, LintRule
    catalog.ts            every chapter + algorithm (ready or "planned")
    problems/*.ts         one file per playable exercise (+ reference solutions in 8 languages)
  runner/
    run.ts                lint → build program → execute → judge
    harness/<lang>.ts     generates a main() per language that runs the 3 tests and the timing loop
    starter.ts            generates the starter code / signature from the problem's Signature
    complexity.ts         growth exponent fitting (Theil–Sen on log n vs log time)
    lint.ts               "no built-in sort" style rules
    report.ts             parses the program's output and builds the result
    executors/
      js.worker.ts        JS / TS (TS stripped by sucrase) in a Web Worker
      python.worker.ts    Python via Pyodide (WebAssembly) in a Web Worker
      remote.ts           Wandbox (default) or a self-hosted Piston server
  editor/                 the small code editor (textarea + highlighted <pre>)
  storage/                IndexedDB (idb), app state (Svelte 5 runes), spaced repetition (SM-2)
src/routes/               / (catalog), /practice/[slug], /review (flashcards), /settings
```

### The Big O check

The generated program calls your function on inputs of growing size `n` (e.g. 1K → 1M for binary
search), and measures the time per call (best of 3 rounds). It then fits `time ≈ c · n^k`:

| growth | k (approximately) |
| --- | --- |
| O(1), O(log n) | 0 – 0.3 |
| O(n), O(n log n) | 1 – 1.2 |
| O(n²) | 2 |

The exercise passes if `k` stays under a tolerance for its target (`MAX_SLOPE` in `complexity.ts`).
Timing cannot tell O(n) from O(n log n) apart, so the check is an upper bound that catches the mistakes
that matter: linear search instead of binary search, O(n²) sorts, copying a list on every recursive call,
comparing all pairs instead of using a hash set.

The protocol between the program and the app is plain text, one line each:
`@@T <i> <json>` (test result), `@@E <i> <msg>` (test error), `@@B <n> <ns> <reps>` (timing),
`@@X <n> <reason>` (timing stopped), `@@D` (done). Everything else is your own output.

### Compiled languages

C, C++, Java, Go and Rust are sent to [Wandbox](https://wandbox.org) (free, public, no key, CORS enabled).
It is a shared service, so a run takes 10–40 seconds and it is sometimes overloaded; timings there are
noisier. Your code is sent to it. In December 2026 its Go sandbox was timing out (HTTP 504) even for
hello world, while C, C++, Java and Rust worked. For something faster and private, run your own [Piston](https://github.com/engineer-man/piston):

```sh
docker run --privileged -dit -p 2000:2000 --name piston_api ghcr.io/engineer-man/piston
# then install the runtimes (see the Piston README): c/c++ (gcc), java, go, rust
```

…and choose **Settings → Piston (self-hosted)** with `http://localhost:2000`.

## Adding the next algorithm

The catalog already lists the rest of the book as `planned` (BFS, trees, Dijkstra, greedy, DP, k-NN…).
To make one playable:

1. Copy `src/lib/algorithms/problems/binary-search.ts` to a new file and edit it:
   - `signature`: function name (camelCase), params and return type.
   - `tests`: exactly three `{ label, args, expected }`.
   - `benchmark`: `sizes` (ascending, wide range) and one generator per param:
     `sorted`, `random`, `permutation` (power-of-two sizes) for `int[]`, or `scalar` for `int`.
   - `bigO`, `rules` (optional regex rules per language), `hints`, `keyIdeas` (flashcard back).
   - `solutions`: a reference solution for each of the 8 languages.
2. In `catalog.ts`, import it and replace the matching `planned({...})` entry.
3. Run `npm test`: it builds every program and runs the JavaScript reference solution through the tests
   and the Big O check. `DUMP_DIR=some/folder npm test` also writes every generated program to disk so
   you can try them in other languages.

Value types are `int`, `int[]` and `bool` for now. Graph and string exercises (BFS, Dijkstra, LCS) need
new types: add them to `ValueType` in `types.ts`, then teach each `harness/<lang>.ts` how to write a
literal of the type and how to print it as JSON, and `starter.ts` how to spell it.
