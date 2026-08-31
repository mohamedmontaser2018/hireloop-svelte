import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getJobById, updateJob, deleteJob, setJobStatus } from '$lib/server/jobs';
import { parseJobForm } from '$lib/server/jobForm';

export const load: PageServerLoad = async ({ params, locals }) => {
	const job = await getJobById(params.id);
	if (!job || job.employer_id !== locals.user!.id) throw error(404, 'Job not found');
	return { job };
};

export const actions: Actions = {
	update: async ({ request, params, locals }) => {
		const form = await request.formData();
		const parsed = parseJobForm(form);
		if ('error' in parsed) return fail(400, { error: parsed.error });

		const job = await updateJob(params.id, locals.user!.id, parsed.input);
		if (!job) return fail(404, { error: 'Job not found.' });
		return { success: true };
	},

	toggleStatus: async ({ params, locals, request }) => {
		const form = await request.formData();
		const nextStatus = String(form.get('status')) === 'open' ? 'open' : 'closed';
		const job = await setJobStatus(params.id, locals.user!.id, nextStatus);
		if (!job) return fail(404, { error: 'Job not found.' });
		return { success: true };
	},

	delete: async ({ params, locals }) => {
		const deleted = await deleteJob(params.id, locals.user!.id);
		if (!deleted) return fail(404, { error: 'Job not found.' });
		throw redirect(303, '/employer/jobs');
	}
};
