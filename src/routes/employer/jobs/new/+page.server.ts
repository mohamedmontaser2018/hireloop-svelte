import { fail, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';
import { createJob } from '$lib/server/jobs';
import { parseJobForm } from '$lib/server/jobForm';

export const actions: Actions = {
	default: async ({ request, locals }) => {
		const form = await request.formData();
		const parsed = parseJobForm(form);
		if ('error' in parsed) return fail(400, { error: parsed.error });

		const job = await createJob(locals.user!.id, parsed.input);
		throw redirect(303, `/employer/jobs/${job.id}/edit`);
	}
};
