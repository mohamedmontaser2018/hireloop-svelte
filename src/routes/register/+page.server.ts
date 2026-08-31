import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { createUser, createSession, SESSION_COOKIE, findUserByEmail } from '$lib/server/auth';

export const load: PageServerLoad = async ({ locals }) => {
	if (locals.user) throw redirect(303, '/');
};

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const form = await request.formData();
		const email = String(form.get('email') ?? '').trim();
		const password = String(form.get('password') ?? '');
		const name = String(form.get('name') ?? '').trim();
		const role = String(form.get('role') ?? '');

		if (!email || !password || !name) {
			return fail(400, { error: 'All fields are required.' });
		}
		if (password.length < 8) {
			return fail(400, { error: 'Password must be at least 8 characters.' });
		}
		if (role !== 'candidate' && role !== 'employer') {
			return fail(400, { error: 'Choose an account type.' });
		}

		const existing = await findUserByEmail(email);
		if (existing) {
			return fail(400, { error: 'An account with that email already exists.' });
		}

		const user = await createUser(email, password, role, name);
		const session = await createSession(user.id);
		cookies.set(SESSION_COOKIE, session.id, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			expires: session.expiresAt
		});

		throw redirect(303, role === 'employer' ? '/employer/jobs' : '/jobs');
	}
};
