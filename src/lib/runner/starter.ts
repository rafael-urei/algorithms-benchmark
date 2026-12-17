import type { Param, Problem, ValueType } from '#lib/algorithms/types.js';
import { functionName, type LangId } from '#lib/languages.js';

const TODO = 'Your code here';

const pyType: Record<ValueType, string> = { int: 'int', bool: 'bool', 'int[]': 'list[int]' };
const tsType: Record<ValueType, string> = { int: 'number', bool: 'boolean', 'int[]': 'number[]' };
const javaType: Record<ValueType, string> = { int: 'int', bool: 'boolean', 'int[]': 'int[]' };
const goType: Record<ValueType, string> = { int: 'int', bool: 'bool', 'int[]': '[]int' };

function cParam(p: Param): string {
	if (p.type === 'int[]') return `int* ${p.name}, int ${p.name}_len`;
	return `${p.type === 'bool' ? 'bool' : 'int'} ${p.name}`;
}

function cppParam(p: Param): string {
	if (p.type === 'int[]') return p.mutable ? `vector<int> ${p.name}` : `const vector<int>& ${p.name}`;
	return `${p.type === 'bool' ? 'bool' : 'int'} ${p.name}`;
}

function rustParam(p: Param): string {
	if (p.type === 'int[]') return p.mutable ? `mut ${p.name}: Vec<i32>` : `${p.name}: &[i32]`;
	return `${p.name}: ${p.type === 'bool' ? 'bool' : 'i32'}`;
}

const rustType: Record<ValueType, string> = { int: 'i32', bool: 'bool', 'int[]': 'Vec<i32>' };
const cppType: Record<ValueType, string> = { int: 'int', bool: 'bool', 'int[]': 'vector<int>' };

/** A placeholder return value that compiles but fails the tests. */
function placeholder(type: ValueType, lang: LangId): string {
	if (type === 'bool') return lang === 'python' ? 'False' : 'false';
	if (type === 'int') return '0';
	switch (lang) {
		case 'cpp':
			return '{}';
		case 'java':
			return 'new int[0]';
		case 'go':
			return 'nil';
		case 'rust':
			return 'Vec::new()';
		default:
			return '[]';
	}
}

/** The function the user has to write, for the "Signature" line in the UI. */
export function signatureLine(problem: Problem, lang: LangId): string {
	const { params, returns, name } = problem.signature;
	const fn = functionName(name, lang);
	switch (lang) {
		case 'python':
			return `def ${fn}(${params.map((p) => `${p.name}: ${pyType[p.type]}`).join(', ')}) -> ${pyType[returns]}`;
		case 'javascript':
			return `function ${fn}(${params.map((p) => p.name).join(', ')})`;
		case 'typescript':
			return `function ${fn}(${params.map((p) => `${p.name}: ${tsType[p.type]}`).join(', ')}): ${tsType[returns]}`;
		case 'c': {
			const ps = params.map(cParam);
			if (returns === 'int[]') return `int* ${fn}(${[...ps, 'int* out_len'].join(', ')})`;
			return `${returns === 'bool' ? 'bool' : 'int'} ${fn}(${ps.join(', ')})`;
		}
		case 'cpp':
			return `${cppType[returns]} ${fn}(${params.map(cppParam).join(', ')})`;
		case 'java':
			return `static ${javaType[returns]} ${fn}(${params.map((p) => `${javaType[p.type]} ${p.name}`).join(', ')})`;
		case 'go':
			return `func ${fn}(${params.map((p) => `${p.name} ${goType[p.type]}`).join(', ')}) ${goType[returns]}`;
		case 'rust':
			return `fn ${fn}(${params.map(rustParam).join(', ')}) -> ${rustType[returns]}`;
	}
}

export function starterCode(problem: Problem, lang: LangId): string {
	const sig = signatureLine(problem, lang);
	const ret = placeholder(problem.signature.returns, lang);
	const returnsArray = problem.signature.returns === 'int[]';
	switch (lang) {
		case 'python':
			return `${sig}:\n    # ${TODO}\n    pass\n`;
		case 'javascript': {
			const { params, returns } = problem.signature;
			const doc = [
				'/**',
				...params.map((p) => ` * @param {${tsType[p.type]}} ${p.name}`),
				` * @returns {${tsType[returns]}}`,
				' */'
			].join('\n');
			return `${doc}\n${sig} {\n    // ${TODO}\n    return ${ret};\n}\n`;
		}
		case 'typescript':
			return `${sig} {\n    // ${TODO}\n    return ${ret};\n}\n`;
		case 'c': {
			const arrays = problem.signature.params.filter((p) => p.type === 'int[]');
			const notes = arrays.map((p) => `// ${p.name} has ${p.name}_len elements.`);
			if (returnsArray) notes.push('// Set *out_len to the length of the array you return (sorting arr in place and returning it is fine).');
			const body = returnsArray ? `    *out_len = 0;\n    return NULL;` : `    return ${ret};`;
			return `${notes.join('\n')}\n${sig} {\n    // ${TODO}\n${body}\n}\n`;
		}
		case 'cpp':
			return `${sig} {\n    // ${TODO}\n    return ${ret};\n}\n`;
		case 'java':
			return `class Solution {\n    ${sig} {\n        // ${TODO}\n        return ${ret};\n    }\n}\n`;
		case 'go':
			return `package main\n\n${sig} {\n    // ${TODO}\n    return ${ret}\n}\n`;
		case 'rust':
			return `${sig} {\n    // ${TODO}\n    todo!()\n}\n`;
	}
}
