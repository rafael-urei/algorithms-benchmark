import type { LintRule } from '../types.js';

export const noBuiltinSort: LintRule[] = [
	{
		pattern: /\bsorted\s*\(|\.sort\s*\(|\bheapq\b/,
		message: 'Built-in sorting (sorted, list.sort, heapq) is not allowed. Write the algorithm yourself.',
		languages: ['python']
	},
	{
		pattern: /\.(sort|toSorted)\s*\(/,
		message: 'Array.prototype.sort is not allowed. Write the algorithm yourself.',
		languages: ['javascript', 'typescript']
	},
	{
		pattern: /\bqsort\s*\(/,
		message: 'qsort is not allowed. Write the algorithm yourself.',
		languages: ['c']
	},
	{
		pattern: /\b(sort|stable_sort|partial_sort|nth_element|make_heap|sort_heap)\s*\(|priority_queue|\bmultiset\b|\bset\s*</,
		message: 'std::sort and sorted containers are not allowed. Write the algorithm yourself.',
		languages: ['cpp']
	},
	{
		pattern: /Arrays\.sort|Collections\.sort|\.sort\s*\(|\.sorted\s*\(|PriorityQueue|TreeSet|TreeMap/,
		message: 'Arrays.sort and sorted collections are not allowed. Write the algorithm yourself.',
		languages: ['java']
	},
	{
		pattern: /\bsort\.|slices\.Sort/,
		message: 'The sort package is not allowed. Write the algorithm yourself.',
		languages: ['go']
	},
	{
		pattern: /\.sort\w*\s*\(|BinaryHeap|BTreeSet|BTreeMap/,
		message: 'sort() and sorted collections are not allowed. Write the algorithm yourself.',
		languages: ['rust']
	}
];
