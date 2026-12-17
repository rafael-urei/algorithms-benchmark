import type { ExecOutcome } from '../report.js';
import { PYODIDE_VERSION, type JsWorkerOut, type PyIn, type PyOut } from './shared.js';

export type LineHandler = (stream: 'out' | 'err', text: string) => void;

interface Collected {
	out: string[];
	err: string[];
}

function collector(onLine?: LineHandler) {
	const c: Collected = { out: [], err: [] };
	const push = (stream: 'out' | 'err', text: string) => {
		(stream === 'out' ? c.out : c.err).push(text);
		onLine?.(stream, text);
	};
	return { c, push };
}

/** JavaScript / TypeScript: a fresh worker per run, killed on timeout. */
export function runJavaScript(
	program: string,
	typescript: boolean,
	timeoutMs: number,
	onLine?: LineHandler
): Promise<ExecOutcome> {
	const runner = typescript ? 'TypeScript (in your browser)' : 'JavaScript (in your browser)';
	const worker = new Worker(new URL('./js.worker.ts', import.meta.url), { type: 'module' });
	const { c, push } = collector(onLine);
	return new Promise((resolve) => {
		const finish = (extra: Partial<ExecOutcome>) => {
			clearTimeout(timer);
			worker.terminate();
			resolve({ stdout: c.out.join('\n'), stderr: c.err.join('\n'), runner, ...extra });
		};
		const timer = setTimeout(() => finish({ timedOut: true }), timeoutMs);
		worker.onmessage = (e: MessageEvent<JsWorkerOut>) => {
			const msg = e.data;
			if (msg.type === 'line') push(msg.stream, msg.text);
			else if (msg.type === 'compile-error') finish({ compileFailed: true, compileOutput: msg.message });
			else if (msg.type === 'done') {
				if (msg.error) push('err', msg.error);
				finish({ exitCode: msg.error ? 1 : 0 });
			}
		};
		worker.onerror = (e) => {
			e.preventDefault();
			push('err', e.message || 'Worker error');
			finish({ exitCode: 1 });
		};
		worker.postMessage({ program, typescript });
	});
}

/**
 * Python: one long-lived Pyodide worker (loading it takes a few seconds), replaced
 * when a run times out.
 */
class PythonRunner {
	#worker: Worker | null = null;
	#ready: Promise<void> | null = null;
	#listener: ((msg: PyOut) => void) | null = null;

	get loaded(): boolean {
		return this.#ready !== null;
	}

	#spawn(): Promise<void> {
		const worker = new Worker(new URL('./python.worker.ts', import.meta.url), { type: 'module' });
		this.#worker = worker;
		worker.onmessage = (e: MessageEvent<PyOut>) => this.#listener?.(e.data);
		return new Promise((resolve, reject) => {
			this.#listener = (msg) => {
				if (msg.type === 'ready') resolve();
				if (msg.type === 'load-error') reject(new Error(msg.message));
			};
			worker.postMessage({ type: 'load' } satisfies PyIn);
		});
	}

	load(): Promise<void> {
		this.#ready ??= this.#spawn().catch((e) => {
			this.#kill();
			throw e;
		});
		return this.#ready;
	}

	#kill() {
		this.#worker?.terminate();
		this.#worker = null;
		this.#ready = null;
		this.#listener = null;
	}

	async run(program: string, timeoutMs: number, onLine?: LineHandler): Promise<ExecOutcome> {
		const runner = `Python ${PYODIDE_VERSION.slice(0, 1)}.${PYODIDE_VERSION.slice(1, 3)} (Pyodide, in your browser)`;
		try {
			await this.load();
		} catch (e) {
			return {
				stdout: '',
				stderr: '',
				runner,
				infraError: `Could not load Python (Pyodide) from the CDN: ${e instanceof Error ? e.message : e}`
			};
		}
		const worker = this.#worker!;
		const { c, push } = collector(onLine);
		return new Promise((resolve) => {
			const finish = (extra: Partial<ExecOutcome>) => {
				clearTimeout(timer);
				this.#listener = null;
				resolve({ stdout: c.out.join('\n'), stderr: c.err.join('\n'), runner, ...extra });
			};
			const timer = setTimeout(() => {
				// The only way to stop a busy Pyodide is to kill the worker.
				this.#kill();
				finish({ timedOut: true });
			}, timeoutMs);
			this.#listener = (msg) => {
				if (msg.type === 'line') push(msg.stream, msg.text);
				else if (msg.type === 'compile-error') finish({ compileFailed: true, compileOutput: msg.message });
				else if (msg.type === 'done') {
					if (msg.error) push('err', msg.error);
					finish({ exitCode: msg.error ? 1 : 0 });
				}
			};
			worker.postMessage({ type: 'run', program } satisfies PyIn);
		});
	}
}

export const python = new PythonRunner();
