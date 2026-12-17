import { error } from '@sveltejs/kit';
import { PROBLEMS, getProblem } from '#lib/algorithms/catalog.js';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => PROBLEMS.map((p) => ({ slug: p.slug }));

export const load: PageLoad = ({ params }) => {
	if (!getProblem(params.slug)) error(404, 'There is no exercise for this algorithm yet.');
	return { slug: params.slug };
};
