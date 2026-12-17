/** Shared between the workers and the main thread (no side effects here). */

export const PYODIDE_VERSION = '314.0.8';
export const PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

export type WorkerLine = { type: 'line'; stream: 'out' | 'err'; text: string };

export type JsWorkerOut = WorkerLine | { type: 'compile-error'; message: string } | { type: 'done'; error?: string };

export type PyIn = { type: 'load' } | { type: 'run'; program: string };
export type PyOut =
	| WorkerLine
	| { type: 'ready' }
	| { type: 'load-error'; message: string }
	| { type: 'compile-error'; message: string }
	| { type: 'done'; error?: string };
