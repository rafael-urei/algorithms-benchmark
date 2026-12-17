import type { Problem } from '../types.js';

export const firstDuplicate: Problem = {
	status: 'ready',
	slug: 'first-duplicate',
	title: 'Duplicate voter (hash set)',
	chapter: 5,
	bigO: 'O(n)',
	spaceO: 'O(n)',
	summary: 'Use a hash table to spot the first value that shows up twice, in one pass.',
	description: [
		'At the polling booth every voter has an ID. `arr` holds the IDs in the order people showed up.',
		'Return the first ID that tries to vote a second time (the duplicate whose second appearance comes earliest). If nobody votes twice, return `-1`.',
		'Comparing every pair is O(n²). A hash table (set) answers "have I seen this?" in O(1) on average, so one pass is enough.'
	],
	hints: [
		'Walk through the list once, keeping a set of the IDs you have already seen.',
		'If the current ID is already in the set, that is your answer.',
		'In C there is no built-in hash set: an array of slots with linear probing is enough. Make it at least twice the input size.'
	],
	keyIdeas: [
		'A hash function maps a key to a slot; lookups, inserts and deletes are O(1) on average.',
		'Worst case is O(n) per operation when everything collides: keep the load factor low and use a good hash.',
		'Great for lookups, de-duplication and caching.',
		'One pass + set membership test → O(n) instead of comparing all pairs O(n²).'
	],
	signature: {
		name: 'firstDuplicate',
		params: [{ name: 'arr', type: 'int[]' }],
		returns: 'int'
	},
	tests: [
		{ label: 'one repeat', args: [[3, 1, 4, 1, 5, 9, 2, 6]], expected: 1 },
		{ label: 'no repeats', args: [[7, 8, 9, 10]], expected: -1 },
		{ label: 'earliest second appearance', args: [[2, 5, 5, 2]], expected: 5 }
	],
	benchmark: {
		sizes: [1 << 8, 1 << 10, 1 << 12, 1 << 14, 1 << 16],
		// No duplicates at all, so every solution has to look at every element.
		args: [{ kind: 'permutation' }]
	},
	rules: [
		{
			pattern: /\bsorted\s*\(|\.sort\s*\(/,
			message: 'Sorting is not the point here: use a set / hash table.',
			languages: ['python', 'javascript', 'typescript', 'java', 'rust']
		}
	],
	solutions: {
		python: `def first_duplicate(arr: list[int]) -> int:
    seen = set()
    for x in arr:
        if x in seen:
            return x
        seen.add(x)
    return -1
`,
		javascript: `function firstDuplicate(arr) {
    const seen = new Set();
    for (const x of arr) {
        if (seen.has(x)) return x;
        seen.add(x);
    }
    return -1;
}
`,
		typescript: `function firstDuplicate(arr: number[]): number {
    const seen = new Set<number>();
    for (const x of arr) {
        if (seen.has(x)) return x;
        seen.add(x);
    }
    return -1;
}
`,
		c: `int first_duplicate(int* arr, int arr_len) {
    // Open-addressing hash set; capacity is a power of two >= 2 * arr_len.
    int cap = 1;
    while (cap < arr_len * 2) cap <<= 1;
    int* slots = malloc(sizeof(int) * cap);
    bool* used = calloc(cap, sizeof(bool));
    int answer = -1;
    for (int i = 0; i < arr_len && answer == -1; i++) {
        unsigned int h = ((unsigned int)arr[i] * 2654435761u) & (cap - 1);
        while (used[h] && slots[h] != arr[i]) h = (h + 1) & (cap - 1);
        if (used[h]) {
            answer = arr[i];
        } else {
            used[h] = true;
            slots[h] = arr[i];
        }
    }
    free(slots);
    free(used);
    return answer;
}
`,
		cpp: `int firstDuplicate(const vector<int>& arr) {
    unordered_set<int> seen;
    for (int x : arr) {
        if (seen.count(x)) return x;
        seen.insert(x);
    }
    return -1;
}
`,
		java: `import java.util.HashSet;

class Solution {
    static int firstDuplicate(int[] arr) {
        HashSet<Integer> seen = new HashSet<>();
        for (int x : arr) {
            if (!seen.add(x)) return x;
        }
        return -1;
    }
}
`,
		go: `package main

func firstDuplicate(arr []int) int {
    seen := make(map[int]bool)
    for _, x := range arr {
        if seen[x] {
            return x
        }
        seen[x] = true
    }
    return -1
}
`,
		rust: `use std::collections::HashSet;

fn first_duplicate(arr: &[i32]) -> i32 {
    let mut seen = HashSet::new();
    for &x in arr {
        if !seen.insert(x) {
            return x;
        }
    }
    -1
}
`
	}
};
