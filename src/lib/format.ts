import type { Problem, Value } from '#lib/algorithms/types.js';

export function formatValue(v: unknown): string {
	if (Array.isArray(v)) return `[${v.map(formatValue).join(', ')}]`;
	return String(v);
}

/** "arr = [1, 3, 5], target = 7" */
export function formatArgs(problem: Problem, args: Value[]): string {
	return problem.signature.params.map((p, i) => `${p.name} = ${formatValue(args[i])}`).join(', ');
}

/** Raw JSON from a program ("[1,2]") → "[1, 2]". */
export function formatRaw(raw: string): string {
	try {
		return formatValue(JSON.parse(raw));
	} catch {
		return raw;
	}
}

export function formatDuration(ns: number): string {
	if (ns < 1_000) return `${ns.toFixed(0)} ns`;
	if (ns < 1_000_000) return `${(ns / 1_000).toFixed(1)} µs`;
	if (ns < 1_000_000_000) return `${(ns / 1_000_000).toFixed(1)} ms`;
	return `${(ns / 1_000_000_000).toFixed(2)} s`;
}

export function formatSize(n: number): string {
	if (n >= 1 << 20 && n % (1 << 20) === 0) return `${n / (1 << 20)}M`;
	if (n >= 1024 && n % 1024 === 0) return `${n / 1024}K`;
	if (n >= 1000 && n % 1000 === 0) return `${n / 1000}k`;
	return String(n);
}

export function relativeDay(ts: number, now = Date.now()): string {
	const days = Math.round((ts - now) / 86_400_000);
	if (ts <= now) return 'now';
	const minutes = Math.round((ts - now) / 60_000);
	if (minutes < 60) return `in ${minutes} min`;
	const hours = Math.round(minutes / 60);
	if (hours < 24) return `in ${hours} h`;
	return days === 1 ? 'tomorrow' : `in ${days} days`;
}

/** Splits "use `low` and `high`" into text and code parts. */
export function inlineCode(text: string): { code: boolean; text: string }[] {
	return text.split('`').map((part, i) => ({ code: i % 2 === 1, text: part }));
}
