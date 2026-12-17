import { PROBLEMS } from '#lib/algorithms/catalog.js';
import type { LangId } from '#lib/languages.js';
import {
	DEFAULT_SETTINGS,
	allCards,
	allSolutions,
	codeKey,
	loadSettings,
	putCard,
	putSolution,
	storeSettings,
	type Settings,
	type Solution
} from './db.js';
import { isDue, newCard, schedule, type Card, type Rating } from './srs.js';

/**
 * App-wide reactive state, mirrored from IndexedDB. Components read from here;
 * every write goes to IndexedDB first and then updates the state.
 */
class AppState {
	ready = $state(false);
	settings = $state<Settings>({ ...DEFAULT_SETTINGS });
	solutions = $state<Record<string, Solution>>({});
	cards = $state<Record<string, Card>>({});
	/** Bumped every minute so "due" counts refresh. */
	now = $state(Date.now());

	#initPromise: Promise<void> | null = null;

	init(): Promise<void> {
		this.#initPromise ??= this.#load();
		return this.#initPromise;
	}

	async reload(): Promise<void> {
		this.#initPromise = this.#load();
		return this.#initPromise;
	}

	async #load(): Promise<void> {
		const [settings, solutions, cards] = await Promise.all([loadSettings(), allSolutions(), allCards()]);
		this.settings = settings;
		this.solutions = Object.fromEntries(solutions.map((s) => [s.key, s]));
		const byId = Object.fromEntries(cards.map((c) => [c.problemId, c]));
		// Every playable problem gets a flashcard, new ones are due right away.
		for (const p of PROBLEMS) byId[p.slug] ??= newCard(p.slug);
		this.cards = byId;
		this.ready = true;
	}

	async updateSettings(patch: Partial<Settings>): Promise<void> {
		this.settings = { ...this.settings, ...patch };
		await storeSettings($state.snapshot(this.settings));
	}

	solvedLangs(problemId: string): LangId[] {
		return Object.values(this.solutions)
			.filter((s) => s.problemId === problemId)
			.map((s) => s.lang);
	}

	solution(problemId: string, lang: LangId): Solution | undefined {
		return this.solutions[codeKey(problemId, lang)];
	}

	get solvedCount(): number {
		return PROBLEMS.filter((p) => this.solvedLangs(p.slug).length > 0).length;
	}

	async saveSolution(problemId: string, lang: LangId, code: string, slope?: number): Promise<void> {
		const solution: Solution = { key: codeKey(problemId, lang), problemId, lang, code, acceptedAt: Date.now(), slope };
		await putSolution(solution);
		this.solutions[solution.key] = solution;
	}

	get dueCards(): Card[] {
		return Object.values(this.cards)
			.filter((c) => isDue(c, this.now))
			.sort((a, b) => a.due - b.due);
	}

	get nextDue(): number | undefined {
		const future = Object.values(this.cards)
			.map((c) => c.due)
			.filter((d) => d > this.now);
		return future.length ? Math.min(...future) : undefined;
	}

	async review(problemId: string, rating: Rating): Promise<void> {
		const card = this.cards[problemId] ?? newCard(problemId);
		const next = schedule($state.snapshot(card), rating);
		await putCard(next);
		this.cards[problemId] = next;
	}
}

export const app = new AppState();
