import type { CatalogEntry, Chapter, PlannedAlgorithm, Problem } from './types.js';
import { binarySearch } from './problems/binary-search.js';
import { selectionSort } from './problems/selection-sort.js';
import { recursiveSum } from './problems/recursive-sum.js';
import { quicksort } from './problems/quicksort.js';
import { firstDuplicate } from './problems/first-duplicate.js';

/** Chapters of "Grokking Algorithms" (2nd edition) by Aditya Bhargava. */
export const CHAPTERS: Chapter[] = [
	{ number: 1, title: 'Introduction to algorithms' },
	{ number: 2, title: 'Selection sort' },
	{ number: 3, title: 'Recursion' },
	{ number: 4, title: 'Quicksort' },
	{ number: 5, title: 'Hash tables' },
	{ number: 6, title: 'Breadth-first search' },
	{ number: 7, title: 'Trees' },
	{ number: 8, title: 'Balanced trees' },
	{ number: 9, title: "Dijkstra's algorithm" },
	{ number: 10, title: 'Greedy algorithms' },
	{ number: 11, title: 'Dynamic programming' },
	{ number: 12, title: 'k-nearest neighbors' },
	{ number: 13, title: 'Where to go next' }
];

const planned = (entry: Omit<PlannedAlgorithm, 'status'>): PlannedAlgorithm => ({
	...entry,
	status: 'planned'
});

/**
 * Every algorithm in the app. `status: 'planned'` entries appear in the list as
 * "coming soon". To make one playable, write a `Problem` in `./problems/` (copy an
 * existing one) and replace the `planned(...)` entry with it.
 */
export const CATALOG: CatalogEntry[] = [
	binarySearch,
	selectionSort,
	recursiveSum,
	planned({
		slug: 'factorial',
		title: 'Factorial',
		chapter: 3,
		bigO: 'O(n)',
		summary: 'The classic recursive function: n! = n × (n-1)!.'
	}),
	quicksort,
	planned({
		slug: 'euclid-gcd',
		title: "Euclid's algorithm (farm plot)",
		chapter: 4,
		bigO: 'O(log n)',
		summary: 'Divide and conquer: the biggest square plot that evenly divides a farm.'
	}),
	planned({
		slug: 'recursive-max',
		title: 'Recursive max & count',
		chapter: 4,
		bigO: 'O(n)',
		summary: 'Find the largest element and count items with D&C recursion.'
	}),
	firstDuplicate,
	planned({
		slug: 'lru-cache',
		title: 'Cache with a hash table',
		chapter: 5,
		bigO: 'O(1)',
		summary: 'Remember results so repeated requests are answered instantly.'
	}),
	planned({
		slug: 'bfs-mango-seller',
		title: 'Breadth-first search',
		chapter: 6,
		bigO: 'O(n)',
		summary: 'Find the closest mango seller in your network (shortest path, unweighted). O(V + E).'
	}),
	planned({
		slug: 'topological-sort',
		title: 'Topological sort',
		chapter: 6,
		bigO: 'O(n)',
		summary: 'Order tasks so every dependency comes first. O(V + E).'
	}),
	planned({
		slug: 'depth-first-search',
		title: 'Depth-first search (file tree)',
		chapter: 7,
		bigO: 'O(n)',
		summary: 'Walk a directory tree and list every file.'
	}),
	planned({
		slug: 'bst',
		title: 'Binary search tree',
		chapter: 7,
		bigO: 'O(log n)',
		summary: 'Insert and search in a BST (O(log n) when balanced).'
	}),
	planned({
		slug: 'huffman-coding',
		title: 'Huffman coding',
		chapter: 7,
		bigO: 'O(n log n)',
		summary: 'Build an optimal prefix code from character frequencies.'
	}),
	planned({
		slug: 'avl-tree',
		title: 'AVL tree rotations',
		chapter: 8,
		bigO: 'O(log n)',
		summary: 'Keep a BST balanced with rotations after each insert.'
	}),
	planned({
		slug: 'dijkstra',
		title: "Dijkstra's shortest path",
		chapter: 9,
		bigO: 'O(n log n)',
		summary: 'Cheapest path in a weighted graph with no negative edges. O((V + E) log V).'
	}),
	planned({
		slug: 'classroom-scheduling',
		title: 'Classroom scheduling',
		chapter: 10,
		bigO: 'O(n log n)',
		summary: 'Greedy: always pick the class that ends soonest.'
	}),
	planned({
		slug: 'set-covering',
		title: 'Set covering (radio stations)',
		chapter: 10,
		bigO: 'O(n²)',
		summary: 'Greedy approximation: pick the station covering the most uncovered states.'
	}),
	planned({
		slug: 'knapsack',
		title: 'Knapsack problem',
		chapter: 11,
		bigO: 'O(n²)',
		summary: 'Dynamic programming grid: the most value that fits in the bag. O(n × W).'
	}),
	planned({
		slug: 'longest-common-substring',
		title: 'Longest common substring',
		chapter: 11,
		bigO: 'O(n²)',
		summary: 'DP grid over two words to find the longest shared run of letters.'
	}),
	planned({
		slug: 'longest-common-subsequence',
		title: 'Longest common subsequence',
		chapter: 11,
		bigO: 'O(n²)',
		summary: 'DP grid: letters in the same order, not necessarily adjacent.'
	}),
	planned({
		slug: 'k-nearest-neighbors',
		title: 'k-nearest neighbors',
		chapter: 12,
		bigO: 'O(n log n)',
		summary: 'Classify or predict by looking at the k closest points.'
	}),
	planned({
		slug: 'bloom-filter',
		title: 'Bloom filter',
		chapter: 13,
		bigO: 'O(1)',
		summary: 'A probabilistic set: maybe in it, or definitely not.'
	})
];

export const PROBLEMS: Problem[] = CATALOG.filter((e): e is Problem => e.status === 'ready');

export function getEntry(slug: string): CatalogEntry | undefined {
	return CATALOG.find((e) => e.slug === slug);
}

export function getProblem(slug: string): Problem | undefined {
	return PROBLEMS.find((p) => p.slug === slug);
}

export function getChapter(number: number): Chapter | undefined {
	return CHAPTERS.find((c) => c.number === number);
}

/** Previous / next playable problem, for navigation. */
export function neighbours(slug: string): { prev?: Problem; next?: Problem } {
	const i = PROBLEMS.findIndex((p) => p.slug === slug);
	return { prev: i > 0 ? PROBLEMS[i - 1] : undefined, next: PROBLEMS[i + 1] };
}
