import type { PageServerLoad } from './$types';
import { searchJobs } from '$lib/server/search';

export const load: PageServerLoad = async ({ url }) => {
	const q = url.searchParams.get('q') ?? '';
	const remote = url.searchParams.get('remote');
	const location = url.searchParams.get('location') ?? '';
	const salaryMin = url.searchParams.get('salaryMin');

	const result = await searchJobs(q, {
		remote: remote === 'true' ? true : undefined,
		location: location || undefined,
		salaryMin: salaryMin ? Number(salaryMin) : undefined
	});

	return {
		query: q,
		remote: remote === 'true',
		location,
		salaryMin: salaryMin ?? '',
		hits: result.hits,
		total: result.estimatedTotalHits
	};
};
