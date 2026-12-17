export type LangId = 'python' | 'javascript' | 'typescript' | 'c' | 'cpp' | 'java' | 'go' | 'rust';

export interface Language {
	id: LangId;
	label: string;
	short: string;
	/** browser: runs locally in a Web Worker. remote: compiled by an online sandbox. */
	runtime: 'browser' | 'remote';
	naming: 'camel' | 'snake';
	lineComment: string;
	blockComment?: [string, string];
	/** Lines ending with one of these open a new indented block. */
	blockOpeners: string[];
	keywords: string[];
	/** Built-in types and well-known names, highlighted differently from keywords. */
	builtins: string[];
	/** Wandbox `language` field used to pick a compiler. */
	wandboxLanguage?: string;
	/** Piston language name. */
	pistonLanguage?: string;
}

const cKeywords = [
	'auto', 'break', 'case', 'const', 'continue', 'default', 'do', 'else', 'enum', 'extern',
	'for', 'goto', 'if', 'inline', 'register', 'restrict', 'return', 'sizeof', 'static',
	'struct', 'switch', 'typedef', 'union', 'volatile', 'while', 'NULL', 'true', 'false'
];
const cTypes = [
	'int', 'long', 'short', 'char', 'float', 'double', 'void', 'bool', 'unsigned', 'signed',
	'size_t', 'int64_t', 'int32_t', 'uint32_t', 'uint64_t', 'malloc', 'calloc', 'realloc',
	'free', 'printf', 'memcpy', 'memset'
];

export const LANGUAGES: Language[] = [
	{
		id: 'python',
		label: 'Python',
		short: 'py',
		runtime: 'browser',
		naming: 'snake',
		lineComment: '#',
		blockOpeners: [':'],
		keywords: [
			'and', 'as', 'assert', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else',
			'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda',
			'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield',
			'None', 'True', 'False'
		],
		builtins: [
			'int', 'list', 'dict', 'set', 'tuple', 'str', 'bool', 'len', 'range', 'print',
			'min', 'max', 'sum', 'sorted', 'enumerate', 'zip', 'self'
		]
	},
	{
		id: 'javascript',
		label: 'JavaScript',
		short: 'js',
		runtime: 'browser',
		naming: 'camel',
		lineComment: '//',
		blockComment: ['/*', '*/'],
		blockOpeners: ['{', '[', '('],
		keywords: [
			'break', 'case', 'catch', 'class', 'const', 'continue', 'default', 'delete', 'do',
			'else', 'export', 'extends', 'finally', 'for', 'function', 'if', 'import', 'in',
			'instanceof', 'let', 'new', 'of', 'return', 'switch', 'this', 'throw', 'try',
			'typeof', 'var', 'void', 'while', 'yield', 'null', 'undefined', 'true', 'false'
		],
		builtins: ['Math', 'Array', 'Map', 'Set', 'Object', 'Number', 'console', 'Infinity', 'NaN']
	},
	{
		id: 'typescript',
		label: 'TypeScript',
		short: 'ts',
		runtime: 'browser',
		naming: 'camel',
		lineComment: '//',
		blockComment: ['/*', '*/'],
		blockOpeners: ['{', '[', '('],
		keywords: [
			'break', 'case', 'catch', 'class', 'const', 'continue', 'default', 'delete', 'do',
			'else', 'export', 'extends', 'finally', 'for', 'function', 'if', 'import', 'in',
			'instanceof', 'let', 'new', 'of', 'return', 'switch', 'this', 'throw', 'try',
			'typeof', 'var', 'void', 'while', 'yield', 'null', 'undefined', 'true', 'false',
			'type', 'interface', 'as', 'readonly', 'enum', 'implements', 'keyof'
		],
		builtins: [
			'number', 'string', 'boolean', 'any', 'unknown', 'never', 'Math', 'Array', 'Map',
			'Set', 'Record', 'Object', 'console', 'Infinity'
		]
	},
	{
		id: 'c',
		label: 'C',
		short: 'c',
		runtime: 'remote',
		naming: 'snake',
		lineComment: '//',
		blockComment: ['/*', '*/'],
		blockOpeners: ['{', '[', '('],
		keywords: cKeywords,
		builtins: cTypes,
		wandboxLanguage: 'C',
		pistonLanguage: 'c'
	},
	{
		id: 'cpp',
		label: 'C++',
		short: 'cpp',
		runtime: 'remote',
		naming: 'camel',
		lineComment: '//',
		blockComment: ['/*', '*/'],
		blockOpeners: ['{', '[', '('],
		keywords: [
			...cKeywords, 'class', 'namespace', 'using', 'template', 'typename', 'public',
			'private', 'protected', 'new', 'delete', 'auto', 'nullptr', 'this', 'constexpr',
			'try', 'catch', 'throw', 'operator'
		],
		builtins: [
			...cTypes, 'std', 'vector', 'string', 'unordered_set', 'unordered_map', 'set', 'map',
			'pair', 'swap', 'sort', 'cout', 'endl'
		],
		wandboxLanguage: 'C++',
		pistonLanguage: 'c++'
	},
	{
		id: 'java',
		label: 'Java',
		short: 'java',
		runtime: 'remote',
		naming: 'camel',
		lineComment: '//',
		blockComment: ['/*', '*/'],
		blockOpeners: ['{', '[', '('],
		keywords: [
			'abstract', 'break', 'case', 'catch', 'class', 'continue', 'default', 'do', 'else',
			'extends', 'final', 'finally', 'for', 'if', 'implements', 'import', 'instanceof',
			'interface', 'new', 'package', 'private', 'protected', 'public', 'return', 'static',
			'super', 'switch', 'this', 'throw', 'throws', 'try', 'var', 'void', 'while', 'null',
			'true', 'false'
		],
		builtins: [
			'int', 'long', 'boolean', 'double', 'char', 'byte', 'short', 'float', 'String',
			'Integer', 'Math', 'Arrays', 'List', 'ArrayList', 'Map', 'HashMap', 'Set', 'HashSet',
			'System'
		],
		wandboxLanguage: 'Java',
		pistonLanguage: 'java'
	},
	{
		id: 'go',
		label: 'Go',
		short: 'go',
		runtime: 'remote',
		naming: 'camel',
		lineComment: '//',
		blockComment: ['/*', '*/'],
		blockOpeners: ['{', '[', '('],
		keywords: [
			'break', 'case', 'chan', 'const', 'continue', 'default', 'defer', 'else',
			'fallthrough', 'for', 'func', 'go', 'goto', 'if', 'import', 'interface', 'map',
			'package', 'range', 'return', 'select', 'struct', 'switch', 'type', 'var', 'nil',
			'true', 'false'
		],
		builtins: [
			'int', 'int64', 'int32', 'bool', 'string', 'byte', 'rune', 'float64', 'len', 'cap',
			'append', 'make', 'new', 'copy', 'panic', 'struct{}'
		],
		wandboxLanguage: 'Go',
		pistonLanguage: 'go'
	},
	{
		id: 'rust',
		label: 'Rust',
		short: 'rs',
		runtime: 'remote',
		naming: 'snake',
		lineComment: '//',
		blockComment: ['/*', '*/'],
		blockOpeners: ['{', '[', '('],
		keywords: [
			'as', 'break', 'const', 'continue', 'crate', 'else', 'enum', 'fn', 'for', 'if', 'impl',
			'in', 'let', 'loop', 'match', 'mod', 'move', 'mut', 'pub', 'ref', 'return', 'self',
			'Self', 'static', 'struct', 'trait', 'type', 'use', 'where', 'while', 'true', 'false'
		],
		builtins: [
			'i32', 'i64', 'u32', 'u64', 'usize', 'isize', 'bool', 'Vec', 'String', 'Option',
			'Some', 'None', 'Ok', 'Err', 'HashSet', 'HashMap', 'std', 'vec'
		],
		wandboxLanguage: 'Rust',
		pistonLanguage: 'rust'
	}
];

export const LANG_IDS = LANGUAGES.map((l) => l.id);

export function getLanguage(id: LangId): Language {
	const lang = LANGUAGES.find((l) => l.id === id);
	if (!lang) throw new Error(`Unknown language: ${id}`);
	return lang;
}

export function isLangId(value: unknown): value is LangId {
	return typeof value === 'string' && (LANG_IDS as string[]).includes(value);
}

/** binarySearch -> binary_search */
export function toSnake(name: string): string {
	return name.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());
}

export function functionName(name: string, lang: LangId): string {
	return getLanguage(lang).naming === 'snake' ? toSnake(name) : name;
}
