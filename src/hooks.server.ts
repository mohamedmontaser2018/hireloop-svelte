import type { Handle } from '@sveltejs/kit';
import { SESSION_COOKIE, getUserForSession } from '$lib/server/auth';
import { ensureJobsIndex } from '$lib/server/search';

// Run once at server boot: create/settings-sync the Meilisearch index so
// the app never serves search requests against a missing or misconfigured
// index. Idempotent, so this is safe even with multiple server instances.
let indexReady: Promise<void> | null = null;
function ensureIndexOnce(): Promise<void> {
	if (!indexReady) indexReady = ensureJobsIndex();
	return indexReady;
}

export const handle: Handle = async ({ event, resolve }) => {
	await ensureIndexOnce();

	const sessionId = event.cookies.get(SESSION_COOKIE);
	if (sessionId) {
		event.locals.user = await getUserForSession(sessionId);
	} else {
		event.locals.user = null;
	}

	return resolve(event);
};
