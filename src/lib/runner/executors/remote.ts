import { getLanguage, type LangId } from '#lib/languages.js';
import type { ExecOutcome } from '../report.js';

/**
 * Compiled languages run on an online sandbox:
 *  - Wandbox (https://wandbox.org): free, public, no key, CORS enabled. Default.
 *  - Piston (https://github.com/engineer-man/piston): self-host with Docker and
 *    point the app at it in Settings. The public Piston API is whitelist-only.
 */

const WANDBOX = 'https://wandbox.org/api';

interface WandboxCompiler {
	name: string;
	language: string;
	version: string;
	switches: { name?: string; type: string; options?: { name: string }[] }[];
}

interface WandboxResult {
	status?: string;
	signal?: string;
	compiler_output?: string;
	compiler_error?: string;
	program_output?: string;
	program_error?: string;
}

let compilerList: Promise<WandboxCompiler[]> | null = null;

function wandboxCompilers(): Promise<WandboxCompiler[]> {
	compilerList ??= fetch(`${WANDBOX}/list.json`)
		.then((r) => {
			if (!r.ok) throw new Error(`HTTP ${r.status}`);
			return r.json() as Promise<WandboxCompiler[]>;
		})
		.catch((e) => {
			compilerList = null;
			throw e;
		});
	return compilerList;
}

/** Newest stable compiler for the language (gcc for C/C++). */
export async function pickWandboxCompiler(lang: LangId): Promise<WandboxCompiler> {
	const wanted = getLanguage(lang).wandboxLanguage;
	const all = (await wandboxCompilers()).filter((c) => c.language === wanted);
	const stable = all.filter((c) => !c.name.includes('head'));
	const pool = stable.length ? stable : all;
	const preferred = lang === 'c' || lang === 'cpp' ? pool.filter((c) => c.name.startsWith('gcc')) : pool;
	const choice = (preferred.length ? preferred : pool)[0];
	if (!choice) throw new Error(`Wandbox has no ${wanted} compiler right now.`);
	return choice;
}

function hasSwitch(c: WandboxCompiler, name: string): boolean {
	return c.switches.some((s) => s.name === name || s.options?.some((o) => o.name === name));
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const isBusy = (r: WandboxResult) =>
	r.status === '126' || /OCI runtime error|Resource temporarily unavailable/.test(`${r.compiler_error}${r.program_error}`);

async function runWandbox(lang: LangId, program: string, onStatus?: (s: string) => void): Promise<ExecOutcome> {
	let compiler: WandboxCompiler;
	try {
		compiler = await pickWandboxCompiler(lang);
	} catch (e) {
		return { stdout: '', stderr: '', runner: 'Wandbox', infraError: `Could not reach Wandbox: ${e instanceof Error ? e.message : e}` };
	}
	const runner = `Wandbox · ${compiler.name}`;
	const options = ['optimize'].filter((o) => hasSwitch(compiler, o)).join(',');
	const body = JSON.stringify({
		compiler: compiler.name,
		code: program,
		options,
		'compiler-option-raw': lang === 'rust' ? '-O' : '',
		save: false
	});

	let result: WandboxResult | null = null;
	let failures = 0;
	for (let attempt = 1; attempt <= 3; attempt++) {
		onStatus?.(attempt === 1 ? `Compiling and running on Wandbox (${compiler.name})…` : `Wandbox is busy, retrying (${attempt}/3)…`);
		try {
			const res = await fetch(`${WANDBOX}/compile.json`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body,
				signal: AbortSignal.timeout(90_000)
			});
			if (!res.ok) throw new Error(res.status === 504 ? 'Wandbox timed out (HTTP 504)' : `HTTP ${res.status}`);
			result = (await res.json()) as WandboxResult;
		} catch (e) {
			result = null;
			const why = e instanceof Error ? (e.name === 'TimeoutError' ? 'no answer after 90 s' : e.message) : String(e);
			// A gateway timeout already cost a minute and a retry rarely helps; other slow failures get one
			// retry, and a quick "busy" answer (handled below) gets up to three.
			if (/504|90 s/.test(why) || ++failures >= 2 || attempt === 3) {
				return {
					stdout: '',
					stderr: '',
					runner,
					infraError: `Wandbox request failed: ${why}. It is a shared free service and its ${compiler.name} sandbox is sometimes too busy to answer; try again later, or use your own Piston server (Settings).`
				};
			}
		}
		if (result && !isBusy(result)) break;
		await sleep(1500 * attempt);
	}
	if (!result || isBusy(result)) {
		return {
			stdout: '',
			stderr: '',
			runner,
			infraError: 'Wandbox is overloaded right now. Try again in a minute, or point the app at your own Piston server in Settings.'
		};
	}

	const stdout = result.program_output ?? '';
	const compileErr = result.compiler_error ?? '';
	const ranProgram = stdout !== '' || (result.program_error ?? '') !== '';
	// The harness prints test results right away, so no output at all + compiler messages = the build failed.
	const compileFailed = !ranProgram && result.status !== '0' && compileErr.trim() !== '';
	return {
		stdout,
		stderr: result.program_error ?? '',
		compileOutput: [result.compiler_output, compileErr].filter(Boolean).join('\n'),
		compileFailed,
		exitCode: result.status === undefined ? null : Number(result.status),
		signal: result.signal || undefined,
		runner
	};
}

interface PistonStage {
	stdout: string;
	stderr: string;
	code: number | null;
	signal: string | null;
	output: string;
}

const PISTON_FILE: Partial<Record<LangId, string>> = {
	c: 'main.c',
	cpp: 'main.cpp',
	java: 'Main.java',
	go: 'main.go',
	rust: 'main.rs'
};

async function runPiston(lang: LangId, program: string, baseUrl: string, onStatus?: (s: string) => void): Promise<ExecOutcome> {
	const url = `${baseUrl.replace(/\/+$/, '')}/api/v2/execute`;
	const runner = `Piston · ${new URL(baseUrl).host}`;
	onStatus?.(`Compiling on Piston (${new URL(baseUrl).host})…`);
	let data: { compile?: PistonStage; run?: PistonStage; message?: string };
	try {
		const res = await fetch(url, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				language: getLanguage(lang).pistonLanguage,
				version: '*',
				files: [{ name: PISTON_FILE[lang], content: program }],
				compile_timeout: 20000,
				run_timeout: 15000
			})
		});
		data = await res.json();
		if (!res.ok) throw new Error(data.message ?? `HTTP ${res.status}`);
	} catch (e) {
		return { stdout: '', stderr: '', runner, infraError: `Piston request to ${url} failed: ${e instanceof Error ? e.message : e}` };
	}
	const compileFailed = !!data.compile && data.compile.code !== 0;
	return {
		stdout: data.run?.stdout ?? '',
		stderr: data.run?.stderr ?? '',
		compileOutput: data.compile?.output,
		compileFailed,
		exitCode: data.run?.code ?? null,
		signal: data.run?.signal ?? undefined,
		runner
	};
}

export function runRemote(
	lang: LangId,
	program: string,
	settings: { runner: 'wandbox' | 'piston'; pistonUrl: string },
	onStatus?: (s: string) => void
): Promise<ExecOutcome> {
	return settings.runner === 'piston' ? runPiston(lang, program, settings.pistonUrl, onStatus) : runWandbox(lang, program, onStatus);
}
