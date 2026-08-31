import type { JobInput } from './jobs';

export function parseJobForm(form: FormData): { input: JobInput } | { error: string } {
	const title = String(form.get('title') ?? '').trim();
	const company = String(form.get('company') ?? '').trim();
	const description = String(form.get('description') ?? '').trim();
	const location = String(form.get('location') ?? '').trim();
	const remote = form.get('remote') === 'true';
	const employmentType = String(form.get('employmentType') ?? 'full-time');
	const salaryMinRaw = String(form.get('salaryMin') ?? '').trim();
	const salaryMaxRaw = String(form.get('salaryMax') ?? '').trim();

	if (!title || !company || !description || !location) {
		return { error: 'Title, company, location, and description are required.' };
	}

	const salaryMin = salaryMinRaw ? Number(salaryMinRaw) : null;
	const salaryMax = salaryMaxRaw ? Number(salaryMaxRaw) : null;
	if (salaryMin !== null && Number.isNaN(salaryMin)) return { error: 'Min salary must be a number.' };
	if (salaryMax !== null && Number.isNaN(salaryMax)) return { error: 'Max salary must be a number.' };
	if (salaryMin !== null && salaryMax !== null && salaryMin > salaryMax) {
		return { error: 'Min salary cannot exceed max salary.' };
	}

	return {
		input: { title, company, description, location, remote, employmentType, salaryMin, salaryMax }
	};
}
