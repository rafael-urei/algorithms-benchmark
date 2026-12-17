import type { Problem } from '../types.js';
import { noBuiltinSort } from './shared-rules.js';

export const selectionSort: Problem = {
	status: 'ready',
	slug: 'selection-sort',
	title: 'Selection sort',
	chapter: 2,
	bigO: 'O(n²)',
	spaceO: 'O(1) extra if done in place',
	summary: 'Sort by repeatedly picking the smallest remaining element.',
	description: [
		'Return the numbers of `arr` sorted from smallest to largest. The list can have duplicates and negative numbers.',
		'Selection sort: find the smallest element and put it first, then the smallest of the rest and put it second, and so on.',
		'Sorting the list in place and returning it is fine. Built-in sort functions are not allowed.'
	],
	hints: [
		'Outer loop: `i` from 0 to n-1, the position you are filling.',
		'Inner loop: scan from `i` to the end and remember the index of the smallest value.',
		'Swap that smallest value into position `i`.'
	],
	keyIdeas: [
		'n passes; pass i scans the n - i unsorted elements → n + (n-1) + … + 1 ≈ n²/2 checks → O(n²).',
		'Big O drops constants: the ½ in n²/2 does not matter.',
		'Can sort in place with only O(1) extra memory.',
		'Arrays allow fast reads by index; linked lists allow fast inserts. Selection sort needs reads.'
	],
	signature: {
		name: 'selectionSort',
		params: [{ name: 'arr', type: 'int[]', mutable: true }],
		returns: 'int[]'
	},
	tests: [
		{ label: 'small list', args: [[5, 3, 6, 2, 10]], expected: [2, 3, 5, 6, 10] },
		{ label: 'duplicates and negatives', args: [[3, -1, 3, 0, -1]], expected: [-1, -1, 0, 3, 3] },
		{ label: 'empty list', args: [[]], expected: [] }
	],
	benchmark: {
		sizes: [128, 256, 512, 1024, 2048],
		args: [{ kind: 'random', max: 1_000_000 }]
	},
	rules: noBuiltinSort,
	solutions: {
		python: `def selection_sort(arr: list[int]) -> list[int]:
    n = len(arr)
    for i in range(n):
        smallest = i
        for j in range(i + 1, n):
            if arr[j] < arr[smallest]:
                smallest = j
        arr[i], arr[smallest] = arr[smallest], arr[i]
    return arr
`,
		javascript: `function selectionSort(arr) {
    for (let i = 0; i < arr.length; i++) {
        let smallest = i;
        for (let j = i + 1; j < arr.length; j++) {
            if (arr[j] < arr[smallest]) smallest = j;
        }
        [arr[i], arr[smallest]] = [arr[smallest], arr[i]];
    }
    return arr;
}
`,
		typescript: `function selectionSort(arr: number[]): number[] {
    for (let i = 0; i < arr.length; i++) {
        let smallest = i;
        for (let j = i + 1; j < arr.length; j++) {
            if (arr[j] < arr[smallest]) smallest = j;
        }
        [arr[i], arr[smallest]] = [arr[smallest], arr[i]];
    }
    return arr;
}
`,
		c: `int* selection_sort(int* arr, int arr_len, int* out_len) {
    for (int i = 0; i < arr_len; i++) {
        int smallest = i;
        for (int j = i + 1; j < arr_len; j++) {
            if (arr[j] < arr[smallest]) smallest = j;
        }
        int tmp = arr[i];
        arr[i] = arr[smallest];
        arr[smallest] = tmp;
    }
    *out_len = arr_len;
    return arr;
}
`,
		cpp: `vector<int> selectionSort(vector<int> arr) {
    for (size_t i = 0; i < arr.size(); i++) {
        size_t smallest = i;
        for (size_t j = i + 1; j < arr.size(); j++) {
            if (arr[j] < arr[smallest]) smallest = j;
        }
        swap(arr[i], arr[smallest]);
    }
    return arr;
}
`,
		java: `class Solution {
    static int[] selectionSort(int[] arr) {
        for (int i = 0; i < arr.length; i++) {
            int smallest = i;
            for (int j = i + 1; j < arr.length; j++) {
                if (arr[j] < arr[smallest]) smallest = j;
            }
            int tmp = arr[i];
            arr[i] = arr[smallest];
            arr[smallest] = tmp;
        }
        return arr;
    }
}
`,
		go: `package main

func selectionSort(arr []int) []int {
    for i := range arr {
        smallest := i
        for j := i + 1; j < len(arr); j++ {
            if arr[j] < arr[smallest] {
                smallest = j
            }
        }
        arr[i], arr[smallest] = arr[smallest], arr[i]
    }
    return arr
}
`,
		rust: `fn selection_sort(mut arr: Vec<i32>) -> Vec<i32> {
    for i in 0..arr.len() {
        let mut smallest = i;
        for j in (i + 1)..arr.len() {
            if arr[j] < arr[smallest] {
                smallest = j;
            }
        }
        arr.swap(i, smallest);
    }
    arr
}
`
	}
};
