import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { LangId } from '#lib/languages.js';
import type { Card } from './srs.js';

export type Theme = 'light' | 'dark' | 'system';
export type RunnerKind = 'wandbox' | 'piston';

export interface Settings {
	language: LangId;
	fontSize: number;
	tabSize: 2 | 4;
	theme: Theme;
	/** Service that compiles C, C++, Java, Go and Rust. */
	runner: RunnerKind;
	/** Base URL of a self-hosted Piston instance, e.g. http://localhost:2000 */
	pistonUrl: string;
}

export const DEFAULT_SETTINGS: Settings = {
	language: 'python',
	fontSize: 14,
	tabSize: 4,
	theme: 'system',
	runner: 'wandbox',
	pistonUrl: 'http://localhost:2000'
};

export interface Draft {
	key: string;
	problemId: string;
	lang: LangId;
	code: string;
	updatedAt: number;
}

/** The last accepted (all tests + Big O passed) code per problem and language. */
export interface Solution {
	key: string;
	problemId: string;
	lang: LangId;
	code: string;
	acceptedAt: number;
	/** Measured growth exponent, e.g. 1.02 for ~n¹. */
	slope?: number;
}

export interface Attempt {
	id?: number;
	problemId: string;
	lang: LangId;
	at: number;
	accepted: boolean;
	testsPassed: number;
	slope?: number;
}

interface AppDB extends DBSchema {
	drafts: { key: string; value: Draft };
	solutions: { key: string; value: Solution; indexes: { byProblem: string } };
	attempts: { key: number; value: Attempt; indexes: { byProblem: string } };
	cards: { key: string; value: Card };
	settings: { key: string; value: Settings };
}

const DB_NAME = 'algorithm-drills';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<AppDB>> | null = null;

export function db(): Promise<IDBPDatabase<AppDB>> {
	dbPromise ??= openDB<AppDB>(DB_NAME, DB_VERSION, {
		upgrade(database) {
			database.createObjectStore('drafts', { keyPath: 'key' });
			database.createObjectStore('solutions', { keyPath: 'key' }).createIndex('byProblem', 'problemId');
			database
				.createObjectStore('attempts', { keyPath: 'id', autoIncrement: true })
				.createIndex('byProblem', 'problemId');
			database.createObjectStore('cards', { keyPath: 'problemId' });
			database.createObjectStore('settings');
		}
	});
	return dbPromise;
}

export const codeKey = (problemId: string, lang: LangId) => `${problemId}::${lang}`;

export async function getDraft(problemId: string, lang: LangId): Promise<Draft | undefined> {
	return (await db()).get('drafts', codeKey(problemId, lang));
}

export async function saveDraft(problemId: string, lang: LangId, code: string): Promise<void> {
	await (await db()).put('drafts', { key: codeKey(problemId, lang), problemId, lang, code, updatedAt: Date.now() });
}

export async function deleteDraft(problemId: string, lang: LangId): Promise<void> {
	await (await db()).delete('drafts', codeKey(problemId, lang));
}

export async function putSolution(solution: Solution): Promise<void> {
	await (await db()).put('solutions', solution);
}

export async function allSolutions(): Promise<Solution[]> {
	return (await db()).getAll('solutions');
}

export async function addAttempt(attempt: Attempt): Promise<void> {
	await (await db()).add('attempts', attempt);
}

export async function attemptsFor(problemId: string): Promise<Attempt[]> {
	return (await db()).getAllFromIndex('attempts', 'byProblem', problemId);
}

export async function allCards(): Promise<Card[]> {
	return (await db()).getAll('cards');
}

export async function putCard(card: Card): Promise<void> {
	await (await db()).put('cards', card);
}

export async function loadSettings(): Promise<Settings> {
	const stored = await (await db()).get('settings', 'app');
	return { ...DEFAULT_SETTINGS, ...stored };
}

export async function storeSettings(settings: Settings): Promise<void> {
	await (await db()).put('settings', settings, 'app');
}

export interface Backup {
	app: 'algorithm-drills';
	version: 1;
	exportedAt: string;
	settings: Settings;
	drafts: Draft[];
	solutions: Solution[];
	attempts: Attempt[];
	cards: Card[];
}

export async function exportAll(): Promise<Backup> {
	const d = await db();
	return {
		app: 'algorithm-drills',
		version: 1,
		exportedAt: new Date().toISOString(),
		settings: await loadSettings(),
		drafts: await d.getAll('drafts'),
		solutions: await d.getAll('solutions'),
		attempts: await d.getAll('attempts'),
		cards: await d.getAll('cards')
	};
}

const STORES = ['drafts', 'solutions', 'attempts', 'cards', 'settings'] as const;

/** Replaces everything with the backup's contents. */
export async function importAll(backup: Backup): Promise<void> {
	if (backup?.app !== 'algorithm-drills' || backup.version !== 1) {
		throw new Error('This file is not an Algorithm Drills backup.');
	}
	const d = await db();
	const tx = d.transaction(STORES, 'readwrite');
	await Promise.all(STORES.map((s) => tx.objectStore(s).clear()));
	await Promise.all([
		...backup.drafts.map((v) => tx.objectStore('drafts').put(v)),
		...backup.solutions.map((v) => tx.objectStore('solutions').put(v)),
		...backup.attempts.map((v) => tx.objectStore('attempts').put(v)),
		...backup.cards.map((v) => tx.objectStore('cards').put(v)),
		tx.objectStore('settings').put({ ...DEFAULT_SETTINGS, ...backup.settings }, 'app')
	]);
	await tx.done;
}

export async function clearAll(): Promise<void> {
	const d = await db();
	const tx = d.transaction(STORES, 'readwrite');
	await Promise.all(STORES.map((s) => tx.objectStore(s).clear()));
	await tx.done;
}
