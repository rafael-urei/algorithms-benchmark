/**
 * A small SM-2 style spaced-repetition scheduler (the algorithm behind Anki-like
 * flashcards). Each card has an ease factor and an interval; answering "good"
 * multiplies the interval by the ease, "again" sends it back to the start.
 */

export type Rating = 'again' | 'hard' | 'good' | 'easy';

export interface Card {
	problemId: string;
	/** Timestamp (ms) when the card is next due. 0 = new card, due now. */
	due: number;
	/** Current interval in days. */
	interval: number;
	ease: number;
	/** Successful reviews in a row. */
	reps: number;
	lapses: number;
	lastReview?: number;
}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const MIN_EASE = 1.3;

export function newCard(problemId: string): Card {
	return { problemId, due: 0, interval: 0, ease: 2.5, reps: 0, lapses: 0 };
}

/** Interval in days the card would get for this rating (0 = relearn in 10 minutes). */
function nextInterval(card: Card, rating: Rating): number {
	switch (rating) {
		case 'again':
			return 0;
		case 'hard':
			return card.reps === 0 ? 1 : Math.max(1, Math.round(card.interval * 1.2));
		case 'good':
			if (card.reps === 0) return 1;
			if (card.reps === 1) return 3;
			return Math.max(card.interval + 1, Math.round(card.interval * card.ease));
		case 'easy':
			if (card.reps === 0) return 4;
			return Math.max(card.interval + 2, Math.round(card.interval * card.ease * 1.3));
	}
}

export function schedule(card: Card, rating: Rating, now = Date.now()): Card {
	const interval = nextInterval(card, rating);
	const easeDelta = { again: -0.2, hard: -0.15, good: 0, easy: 0.15 }[rating];
	return {
		...card,
		interval,
		ease: Math.max(MIN_EASE, card.ease + easeDelta),
		reps: rating === 'again' ? 0 : card.reps + 1,
		lapses: rating === 'again' ? card.lapses + 1 : card.lapses,
		due: now + (interval === 0 ? 10 * MINUTE : interval * DAY),
		lastReview: now
	};
}

/** Label for the rating buttons, e.g. "10m", "1d", "3d", "2mo". */
export function previewLabel(card: Card, rating: Rating): string {
	return formatDays(nextInterval(card, rating));
}

export function formatDays(days: number): string {
	if (days === 0) return '10m';
	if (days < 30) return `${days}d`;
	if (days < 365) return `${Math.round(days / 30)}mo`;
	return `${(days / 365).toFixed(1)}y`;
}

export function isDue(card: Card, now = Date.now()): boolean {
	return card.due <= now;
}
