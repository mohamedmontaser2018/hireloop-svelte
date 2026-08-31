import type { PageServerLoad } from './$types';
import { listJobsForEmployer } from '$lib/server/jobs';

export const load: PageServerLoad = async ({ locals }) => {
	const jobs = await listJobsForEmployer(locals.user!.id);
	return { jobs };
};
