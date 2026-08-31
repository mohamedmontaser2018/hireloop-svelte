import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getJobById } from '$lib/server/jobs';
import { listApplicantsForJob } from '$lib/server/applications';

export const load: PageServerLoad = async ({ params, locals }) => {
	const job = await getJobById(params.id);
	if (!job || job.employer_id !== locals.user!.id) throw error(404, 'Job not found');

	const applicants = await listApplicantsForJob(job.id);
	return { job, applicants };
};
