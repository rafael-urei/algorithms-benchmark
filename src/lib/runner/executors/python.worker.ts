/// <reference lib="webworker" />
/* Runs Python in the browser with Pyodide (CPython compiled to WebAssembly). */
import { PYODIDE_INDEX_URL, type PyIn, type PyOut } from './shared.js';

interface PyProxy {
	destroy(): void;
}
interface Pyodide {
	globals: { get(name: string): () => PyProxy };
	setStdout(opts: { batched: (s: string) => void }): void;
	setStderr(opts: { batched: (s: string) => void }): void;
	runPythonAsync(code: string, opts?: { globals?: PyProxy }): Promise<unknown>;
}

const post = (msg: PyOut) => self.postMessage(msg);
let pyodide: Promise<Pyodide> | null = null;

function load(): Promise<Pyodide> {
	pyodide ??= (async () => {
		const mod = await import(/* @vite-ignore */ `${PYODIDE_INDEX_URL}pyodide.mjs`);
		const py: Pyodide = await mod.loadPyodide({ indexURL: PYODIDE_INDEX_URL });
		py.setStdout({ batched: (text) => post({ type: 'line', stream: 'out', text }) });
		py.setStderr({ batched: (text) => post({ type: 'line', stream: 'err', text }) });
		return py;
	})();
	return pyodide;
}

self.onmessage = async (event: MessageEvent<PyIn>) => {
	const msg = event.data;
	let py: Pyodide;
	try {
		py = await load();
	} catch (e) {
		pyodide = null;
		post({ type: 'load-error', message: e instanceof Error ? e.message : String(e) });
		return;
	}
	if (msg.type === 'load') {
		post({ type: 'ready' });
		return;
	}
	// A fresh namespace per run, so definitions from earlier runs don't leak in.
	const namespace = py.globals.get('dict')();
	try {
		await py.runPythonAsync(msg.program, { globals: namespace });
		post({ type: 'done' });
	} catch (e) {
		const message = e instanceof Error ? e.message : String(e);
		const last = message.trim().split('\n').pop() ?? '';
		if (/^(SyntaxError|IndentationError|TabError)\b/.test(last)) {
			post({ type: 'compile-error', message: cleanTraceback(message) });
		} else {
			post({ type: 'done', error: cleanTraceback(message) });
		}
	} finally {
		namespace.destroy();
	}
};

/** Drops Pyodide's internal frames from the traceback. */
function cleanTraceback(message: string): string {
	const lines = message.split('\n');
	const start = lines.findIndex((l) => l.includes('File "<exec>"'));
	return start > 0 ? ['Traceback (most recent call last):', ...lines.slice(start)].join('\n') : message;
}
