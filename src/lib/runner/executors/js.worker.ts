/// <reference lib="webworker" />
import { transform } from 'sucrase';
import type { JsWorkerOut } from './shared.js';

const post = (msg: JsWorkerOut) => self.postMessage(msg);

function format(args: unknown[]): string {
	return args
		.map((a) => {
			if (typeof a === 'string') return a;
			try {
				return JSON.stringify(a);
			} catch {
				return String(a);
			}
		})
		.join(' ');
}

const out = (...args: unknown[]) => post({ type: 'line', stream: 'out', text: format(args) });
const err = (...args: unknown[]) => post({ type: 'line', stream: 'err', text: format(args) });
console.log = out;
console.info = out;
console.debug = out;
console.warn = err;
console.error = err;

self.onmessage = (event: MessageEvent<{ program: string; typescript: boolean }>) => {
	const { program, typescript } = event.data;
	let js = program;
	if (typescript) {
		try {
			js = transform(program, { transforms: ['typescript'], disableESTransforms: true }).code;
		} catch (e) {
			post({ type: 'compile-error', message: e instanceof Error ? e.message : String(e) });
			return;
		}
	}
	let run: () => void;
	try {
		run = new Function(js) as () => void;
	} catch (e) {
		post({ type: 'compile-error', message: e instanceof Error ? `${e.name}: ${e.message}` : String(e) });
		return;
	}
	try {
		run();
		post({ type: 'done' });
	} catch (e) {
		post({ type: 'done', error: e instanceof Error ? `${e.name}: ${e.message}` : String(e) });
	}
};
