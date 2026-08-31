import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { findUserByEmail, verifyPassword, createSession, SESSION_COOKIE } from '$lib/server/auth';

export const load: PageServerLoad = async ({ locals }) => {
	if (locals.user) throw redirect(303, '/');
};

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const form = await request.formData();
		const email = String(form.get('email') ?? '').trim();
		const password = String(form.get('password') ?? '');

		const user = await findUserByEmail(email);
		if (!user || !(await verifyPassword(password, user.password_hash))) {
			return fail(400, { error: 'Invalid email or password.' });
		}

		const session = await createSession(user.id);
		cookies.set(SESSION_COOKIE, session.id, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			expires: session.expiresAt
		});

		throw redirect(303, user.role === 'employer' ? '/employer/jobs' : '/jobs');
	}
};
