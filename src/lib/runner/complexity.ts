import type { BigO } from '#lib/algorithms/types.js';

export interface BenchPoint {
	n: number;
	/** Average nanoseconds per call. */
	ns: number;
	reps: number;
}

/**
 * Empirical Big O: time the function on growing inputs and fit
 *   log(time) = k · log(n) + c
 * The slope k is the growth exponent: ~0 for O(1)/O(log n), ~1 for O(n),
 * ~1.1 for O(n log n), ~2 for O(n²). Timing can't tell n from n log n apart
 * reliably, so the check is an upper bound with some tolerance.
 */
export const MAX_SLOPE: Record<BigO, number> = {
	'O(1)': 0.5,
	'O(log n)': 0.5,
	// Caches, allocators and call stacks make real O(n) code look a bit worse than n¹.
	'O(n)': 1.5,
	'O(n log n)': 1.55,
	'O(n²)': 2.5,
	'O(n³)': 3.4,
	'O(2ⁿ)': Infinity
};

/**
 * Slope of log(ns) against log(n), using the largest sizes (the most asymptotic).
 * Theil–Sen estimator: the median of the slopes between every pair of points, so
 * one noisy measurement (a busy shared server, a GC pause) can't swing the result.
 */
export function growthSlope(points: BenchPoint[], maxPoints = 5): number | undefined {
	const usable = points.filter((p) => p.n > 0 && p.ns > 0).slice(-maxPoints);
	const slopes: number[] = [];
	for (let i = 0; i < usable.length; i++) {
		for (let j = i + 1; j < usable.length; j++) {
			const dx = Math.log(usable[j].n) - Math.log(usable[i].n);
			if (dx > 0) slopes.push((Math.log(usable[j].ns) - Math.log(usable[i].ns)) / dx);
		}
	}
	if (slopes.length === 0) return undefined;
	slopes.sort((a, b) => a - b);
	const mid = slopes.length >> 1;
	return slopes.length % 2 ? slopes[mid] : (slopes[mid - 1] + slopes[mid]) / 2;
}

/** Human-readable class for a measured slope. */
export function describeSlope(slope: number): string {
	if (slope < 0.3) return 'O(1) or O(log n)';
	if (slope < 0.75) return '≈ O(√n)';
	if (slope < 1.5) return 'O(n) or O(n log n)';
	if (slope < 1.75) return '≈ O(n^1.5)';
	if (slope < 2.5) return 'O(n²)';
	if (slope < 3.4) return 'O(n³)';
	return 'worse than O(n³)';
}

export interface ComplexityVerdict {
	expected: BigO;
	points: BenchPoint[];
	slope?: number;
	measured: string;
	passed: boolean;
	/** Why the benchmark stopped early, if it did. */
	stoppedAt?: { n: number; reason: string };
	note?: string;
}

export function judgeComplexity(
	expected: BigO,
	points: BenchPoint[],
	stoppedAt?: { n: number; reason: string },
	totalSizes?: number
): ComplexityVerdict {
	const slope = growthSlope(points);
	const base = { expected, points, slope, stoppedAt };

	if (stoppedAt?.reason.startsWith('error')) {
		return { ...base, measured: 'error', passed: false, note: `Your function failed on a large input (n = ${stoppedAt.n}): ${stoppedAt.reason.replace(/^error:\s*/, '')}` };
	}
	if (slope === undefined) {
		const why = stoppedAt?.reason === 'slow' ? `A single call with n = ${stoppedAt.n} took too long.` : 'Not enough measurements.';
		return { ...base, measured: 'too slow', passed: false, note: why };
	}

	const measured = describeSlope(slope);
	const passed = slope <= MAX_SLOPE[expected];
	let note: string | undefined;
	if (stoppedAt?.reason === 'slow') {
		note = `Stopped at n = ${stoppedAt.n}: one call took too long.`;
		// Being too slow to finish the larger sizes is itself a sign of the wrong growth rate.
		if (passed && totalSizes && points.length < Math.ceil(totalSizes / 2)) {
			return { ...base, measured, passed: false, note };
		}
	} else if (stoppedAt?.reason === 'budget') {
		note = `Stopped at n = ${stoppedAt.n} to stay within the time budget.`;
	}
	return { ...base, measured, passed, note };
}
