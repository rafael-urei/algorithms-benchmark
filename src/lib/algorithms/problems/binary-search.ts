import type { Problem } from '../types.js';

export const binarySearch: Problem = {
	status: 'ready',
	slug: 'binary-search',
	title: 'Binary search',
	chapter: 1,
	bigO: 'O(log n)',
	spaceO: 'O(1)',
	summary: 'Find a number in a sorted list by halving the search space each step.',
	description: [
		'You get a sorted list `arr` (smallest to largest, no duplicates) and a number `target`.',
		'Return the index of `target` in `arr`, or `-1` if it is not there.',
		'Checking every element is O(n). Use the list being sorted: compare against the middle element and throw away the half that cannot contain the target.'
	],
	hints: [
		'Keep two indexes, `low` and `high`, for the part of the list you are still searching.',
		'While `low <= high`: look at `mid = (low + high) / 2` (rounded down).',
		'If `arr[mid]` is too big, the answer is to the left: `high = mid - 1`. If it is too small: `low = mid + 1`.'
	],
	keyIdeas: [
		'Works only on sorted data.',
		'Each step halves the remaining range, so it takes at most log₂(n) + 1 steps.',
		'1,000,000 items → about 20 guesses, versus up to 1,000,000 for simple search.',
		'Loop while low <= high; move low or high past mid so the range always shrinks.'
	],
	signature: {
		name: 'binarySearch',
		params: [
			{ name: 'arr', type: 'int[]' },
			{ name: 'target', type: 'int' }
		],
		returns: 'int'
	},
	tests: [
		{ label: 'target in the middle', args: [[1, 3, 5, 7, 9, 11], 7], expected: 3 },
		{ label: 'target missing', args: [[2, 4, 6, 8, 10], 5], expected: -1 },
		{ label: 'last element, negatives', args: [[-8, -3, 0, 4, 15, 23, 42], 42], expected: 6 }
	],
	benchmark: {
		sizes: [1 << 10, 1 << 12, 1 << 14, 1 << 16, 1 << 18, 1 << 20],
		args: [
			{ kind: 'sorted', step: 2 },
			// An element two thirds of the way in: a linear scan from either end has to walk n/3 items.
			{ kind: 'scalar', value: (n) => 2 * Math.floor((2 * n) / 3) }
		]
	},
	rules: [
		{
			pattern: /\.(index|indexOf|includes|find|findIndex|binarySearch|binary_search|contains)\s*\(|\bbisect\b|\bbsearch\s*\(|lower_bound|upper_bound|sort\.Search|slices\.(Index|BinarySearch)/,
			message: 'Built-in search helpers are not allowed. Write the loop yourself.'
		}
	],
	solutions: {
		python: `def binary_search(arr: list[int], target: int) -> int:
    low, high = 0, len(arr) - 1
    while low <= high:
        mid = (low + high) // 2
        guess = arr[mid]
        if guess == target:
            return mid
        if guess > target:
            high = mid - 1
        else:
            low = mid + 1
    return -1
`,
		javascript: `function binarySearch(arr, target) {
    let low = 0;
    let high = arr.length - 1;
    while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        const guess = arr[mid];
        if (guess === target) return mid;
        if (guess > target) high = mid - 1;
        else low = mid + 1;
    }
    return -1;
}
`,
		typescript: `function binarySearch(arr: number[], target: number): number {
    let low = 0;
    let high = arr.length - 1;
    while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        const guess = arr[mid];
        if (guess === target) return mid;
        if (guess > target) high = mid - 1;
        else low = mid + 1;
    }
    return -1;
}
`,
		c: `int binary_search(int* arr, int arr_len, int target) {
    int low = 0, high = arr_len - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) return mid;
        if (arr[mid] > target) high = mid - 1;
        else low = mid + 1;
    }
    return -1;
}
`,
		cpp: `int binarySearch(const vector<int>& arr, int target) {
    int low = 0, high = (int)arr.size() - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) return mid;
        if (arr[mid] > target) high = mid - 1;
        else low = mid + 1;
    }
    return -1;
}
`,
		java: `class Solution {
    static int binarySearch(int[] arr, int target) {
        int low = 0, high = arr.length - 1;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (arr[mid] == target) return mid;
            if (arr[mid] > target) high = mid - 1;
            else low = mid + 1;
        }
        return -1;
    }
}
`,
		go: `package main

func binarySearch(arr []int, target int) int {
    low, high := 0, len(arr)-1
    for low <= high {
        mid := low + (high-low)/2
        if arr[mid] == target {
            return mid
        }
        if arr[mid] > target {
            high = mid - 1
        } else {
            low = mid + 1
        }
    }
    return -1
}
`,
		rust: `fn binary_search(arr: &[i32], target: i32) -> i32 {
    let (mut low, mut high) = (0i32, arr.len() as i32 - 1);
    while low <= high {
        let mid = low + (high - low) / 2;
        let guess = arr[mid as usize];
        if guess == target {
            return mid;
        }
        if guess > target {
            high = mid - 1;
        } else {
            low = mid + 1;
        }
    }
    -1
}
`
	}
};
