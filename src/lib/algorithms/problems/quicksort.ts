import type { Problem } from '../types.js';
import { noBuiltinSort } from './shared-rules.js';

export const quicksort: Problem = {
	status: 'ready',
	slug: 'quicksort',
	title: 'Quicksort',
	chapter: 4,
	bigO: 'O(n log n)',
	spaceO: 'O(log n) stack on average',
	summary: 'Divide and conquer: pick a pivot, split into smaller and bigger, sort each side.',
	description: [
		'Return the numbers of `arr` sorted from smallest to largest, using quicksort.',
		'Pick a pivot, split the other elements into those smaller and those bigger than it, then sort both parts recursively: `quicksort(less) + [pivot] + quicksort(greater)`.',
		'On average this is O(n log n). It is measured on random lists, so any reasonable pivot works, but the first element is a bad choice for lists that are already sorted.'
	],
	hints: [
		'Base case: lists with 0 or 1 elements are already sorted.',
		'Use the middle element (or a random one) as the pivot.',
		'Watch out for duplicates of the pivot: keep them in an "equal" group, or put them on one side consistently.'
	],
	keyIdeas: [
		'Divide and conquer: find a base case, then shrink the problem until you reach it.',
		'Partitioning a level touches all n elements; with good pivots there are log n levels → O(n log n).',
		'Worst case (bad pivot every time, e.g. first element of a sorted list): n levels → O(n²).',
		'A random pivot gives O(n log n) on average.'
	],
	signature: {
		name: 'quicksort',
		params: [{ name: 'arr', type: 'int[]', mutable: true }],
		returns: 'int[]'
	},
	tests: [
		{ label: 'small list', args: [[10, 5, 2, 3]], expected: [2, 3, 5, 10] },
		{ label: 'duplicates and negatives', args: [[8, 8, 1, 8, -2, 0]], expected: [-2, 0, 1, 8, 8, 8] },
		{ label: 'already sorted', args: [[1, 2, 3, 4, 5, 6, 7]], expected: [1, 2, 3, 4, 5, 6, 7] }
	],
	benchmark: {
		sizes: [1000, 2000, 4000, 8000, 16000, 32000],
		args: [{ kind: 'random', max: 1_000_000 }]
	},
	rules: noBuiltinSort,
	solutions: {
		python: `def quicksort(arr: list[int]) -> list[int]:
    if len(arr) < 2:
        return arr  # base case: already sorted
    pivot = arr[len(arr) // 2]
    less = [x for x in arr if x < pivot]
    equal = [x for x in arr if x == pivot]
    greater = [x for x in arr if x > pivot]
    return quicksort(less) + equal + quicksort(greater)
`,
		javascript: `function quicksort(arr) {
    if (arr.length < 2) return arr; // base case
    const pivot = arr[Math.floor(arr.length / 2)];
    const less = arr.filter((x) => x < pivot);
    const equal = arr.filter((x) => x === pivot);
    const greater = arr.filter((x) => x > pivot);
    return [...quicksort(less), ...equal, ...quicksort(greater)];
}
`,
		typescript: `function quicksort(arr: number[]): number[] {
    if (arr.length < 2) return arr; // base case
    const pivot = arr[Math.floor(arr.length / 2)];
    const less = arr.filter((x) => x < pivot);
    const equal = arr.filter((x) => x === pivot);
    const greater = arr.filter((x) => x > pivot);
    return [...quicksort(less), ...equal, ...quicksort(greater)];
}
`,
		c: `static void quicksort_range(int* arr, int lo, int hi) {
    if (lo >= hi) return; // base case
    int pivot = arr[lo + (hi - lo) / 2];
    int i = lo, j = hi;
    while (i <= j) {
        while (arr[i] < pivot) i++;
        while (arr[j] > pivot) j--;
        if (i <= j) {
            int tmp = arr[i];
            arr[i] = arr[j];
            arr[j] = tmp;
            i++;
            j--;
        }
    }
    quicksort_range(arr, lo, j);
    quicksort_range(arr, i, hi);
}

int* quicksort(int* arr, int arr_len, int* out_len) {
    quicksort_range(arr, 0, arr_len - 1);
    *out_len = arr_len;
    return arr;
}
`,
		cpp: `vector<int> quicksort(vector<int> arr) {
    if (arr.size() < 2) return arr; // base case
    int pivot = arr[arr.size() / 2];
    vector<int> less, equal, greater;
    for (int x : arr) {
        if (x < pivot) less.push_back(x);
        else if (x == pivot) equal.push_back(x);
        else greater.push_back(x);
    }
    vector<int> result = quicksort(std::move(less));
    result.insert(result.end(), equal.begin(), equal.end());
    vector<int> right = quicksort(std::move(greater));
    result.insert(result.end(), right.begin(), right.end());
    return result;
}
`,
		java: `class Solution {
    static int[] quicksort(int[] arr) {
        quicksortRange(arr, 0, arr.length - 1);
        return arr;
    }

    static void quicksortRange(int[] arr, int lo, int hi) {
        if (lo >= hi) return; // base case
        int pivot = arr[lo + (hi - lo) / 2];
        int i = lo, j = hi;
        while (i <= j) {
            while (arr[i] < pivot) i++;
            while (arr[j] > pivot) j--;
            if (i <= j) {
                int tmp = arr[i];
                arr[i] = arr[j];
                arr[j] = tmp;
                i++;
                j--;
            }
        }
        quicksortRange(arr, lo, j);
        quicksortRange(arr, i, hi);
    }
}
`,
		go: `package main

func quicksort(arr []int) []int {
    if len(arr) < 2 {
        return arr // base case
    }
    pivot := arr[len(arr)/2]
    var less, equal, greater []int
    for _, x := range arr {
        switch {
        case x < pivot:
            less = append(less, x)
        case x == pivot:
            equal = append(equal, x)
        default:
            greater = append(greater, x)
        }
    }
    result := append(quicksort(less), equal...)
    return append(result, quicksort(greater)...)
}
`,
		rust: `fn quicksort(arr: Vec<i32>) -> Vec<i32> {
    if arr.len() < 2 {
        return arr; // base case
    }
    let pivot = arr[arr.len() / 2];
    let less: Vec<i32> = arr.iter().copied().filter(|&x| x < pivot).collect();
    let equal: Vec<i32> = arr.iter().copied().filter(|&x| x == pivot).collect();
    let greater: Vec<i32> = arr.iter().copied().filter(|&x| x > pivot).collect();
    let mut result = quicksort(less);
    result.extend(equal);
    result.extend(quicksort(greater));
    result
}
`
	}
};
