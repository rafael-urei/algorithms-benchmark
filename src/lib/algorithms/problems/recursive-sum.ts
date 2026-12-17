import type { Problem } from '../types.js';

export const recursiveSum: Problem = {
	status: 'ready',
	slug: 'recursive-sum',
	title: 'Recursive sum',
	chapter: 3,
	bigO: 'O(n)',
	spaceO: 'O(n) call stack',
	summary: 'Add up a list with recursion instead of a loop: base case + recursive case.',
	description: [
		'Return the sum of all numbers in `arr`. The sum of an empty list is `0`.',
		'Loops (`for`, `while`) and built-ins like `sum` or `reduce` are not allowed: the function must call itself.',
		'Every recursive function has a base case (when to stop) and a recursive case (a smaller version of the same problem).'
	],
	hints: [
		'Base case: an empty list sums to 0.',
		'Recursive case: the first element plus the sum of the rest.',
		'Careful: in Python and JavaScript, `arr[1:]` / `arr.slice(1)` copies the list, which makes the whole thing O(n²). Pass an index instead (a helper function or a default parameter). In Go, Rust and C a slice is just a view, so it stays O(n).'
	],
	keyIdeas: [
		'Base case: when the function stops calling itself (empty list → 0).',
		'Recursive case: sum(list) = first + sum(rest).',
		'Each call waits on the call stack, so recursion uses O(n) memory here.',
		'Copying the rest of the list on every call turns O(n) into O(n²); pass an index or a view.'
	],
	signature: {
		name: 'recursiveSum',
		params: [{ name: 'arr', type: 'int[]' }],
		returns: 'int'
	},
	tests: [
		{ label: 'small list', args: [[2, 4, 6]], expected: 12 },
		{ label: 'empty list', args: [[]], expected: 0 },
		{ label: 'negatives', args: [[7, -3, 10, -4, 5]], expected: 15 }
	],
	benchmark: {
		sizes: [256, 512, 1024, 2048, 4096],
		args: [{ kind: 'random', max: 1000 }]
	},
	rules: [
		{
			pattern: /\b(for|while)\b/,
			message: 'No loops here (for/while). Make the function call itself.',
			languages: ['python', 'javascript', 'typescript', 'c', 'cpp', 'java']
		},
		{ pattern: /\bfor\b|\bgoto\b/, message: 'No loops here (for). Make the function call itself.', languages: ['go'] },
		{ pattern: /\b(for|while|loop)\b/, message: 'No loops here (for/while/loop). Make the function call itself.', languages: ['rust'] },
		{ pattern: /(?<![\w.])sum\s*\(|\breduce\s*\(|\bfunctools\b|\bmath\.fsum\b/, message: 'Built-in sum/reduce is not allowed.', languages: ['python'] },
		{ pattern: /\.(reduce|reduceRight|forEach|map)\s*\(/, message: 'reduce/forEach/map are loops in disguise. Use recursion.', languages: ['javascript', 'typescript'] },
		{ pattern: /\.stream\s*\(|IntStream|\.forEach\s*\(/, message: 'Streams and forEach are loops in disguise. Use recursion.', languages: ['java'] },
		{ pattern: /\b(accumulate|reduce|for_each)\s*\(|\bgoto\b/, message: 'accumulate/reduce/for_each are not allowed. Use recursion.', languages: ['cpp', 'c'] },
		{ pattern: /\.(sum|fold|for_each|product|reduce)\b/, message: 'Iterator sum/fold are not allowed. Use recursion.', languages: ['rust'] }
	],
	solutions: {
		python: `def recursive_sum(arr: list[int]) -> int:
    def sum_from(i: int) -> int:
        if i == len(arr):           # base case: nothing left
            return 0
        return arr[i] + sum_from(i + 1)  # recursive case
    return sum_from(0)
`,
		javascript: `function recursiveSum(arr, i = 0) {
    if (i === arr.length) return 0;          // base case
    return arr[i] + recursiveSum(arr, i + 1); // recursive case
}
`,
		typescript: `function recursiveSum(arr: number[], i = 0): number {
    if (i === arr.length) return 0;          // base case
    return arr[i] + recursiveSum(arr, i + 1); // recursive case
}
`,
		c: `int recursive_sum(int* arr, int arr_len) {
    if (arr_len == 0) return 0;                        // base case
    return arr[0] + recursive_sum(arr + 1, arr_len - 1); // the rest is just a pointer
}
`,
		cpp: `int sumFrom(const vector<int>& arr, size_t i) {
    if (i == arr.size()) return 0;      // base case
    return arr[i] + sumFrom(arr, i + 1); // recursive case
}

int recursiveSum(const vector<int>& arr) {
    return sumFrom(arr, 0);
}
`,
		java: `class Solution {
    static int recursiveSum(int[] arr) {
        return sumFrom(arr, 0);
    }

    static int sumFrom(int[] arr, int i) {
        if (i == arr.length) return 0;      // base case
        return arr[i] + sumFrom(arr, i + 1); // recursive case
    }
}
`,
		go: `package main

func recursiveSum(arr []int) int {
    if len(arr) == 0 {
        return 0 // base case
    }
    return arr[0] + recursiveSum(arr[1:]) // arr[1:] is a view, no copy
}
`,
		rust: `fn recursive_sum(arr: &[i32]) -> i32 {
    if arr.is_empty() {
        return 0; // base case
    }
    arr[0] + recursive_sum(&arr[1..]) // &arr[1..] is a view, no copy
}
`
	}
};
