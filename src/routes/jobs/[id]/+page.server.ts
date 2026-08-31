import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getJobById } from '$lib/server/jobs';
import { applyToJob, hasApplied } from '$lib/server/applications';

export const load: PageServerLoad = async ({ params, locals }) => {
	const job = await getJobById(params.id);
	if (!job) throw error(404, 'Job not found');

	let alreadyApplied = false;
	if (locals.user?.role === 'candidate') {
		alreadyApplied = await hasApplied(job.id, locals.user.id);
	}

	return { job, alreadyApplied };
};

export const actions: Actions = {
	apply: async ({ params, locals }) => {
		if (!locals.user) {
			return fail(401, { error: 'Log in as a candidate to apply.' });
		}
		if (locals.user.role !== 'candidate') {
			return fail(403, { error: 'Only candidate accounts can apply to jobs.' });
		}

		const result = await applyToJob(params.id, locals.user.id);
		if (result.status === 'duplicate') {
			return fail(409, { error: 'You already applied to this job.', duplicate: true, success: false });
		}
		return { success: true, error: undefined, duplicate: false };
	}
};
