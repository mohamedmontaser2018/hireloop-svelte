import { pool } from '../src/lib/server/db';
import { createUser } from '../src/lib/server/auth';
import { meili, JOBS_INDEX } from '../src/lib/server/search';

let counter = 0;
function uniqueEmail(prefix: string) {
	counter += 1;
	return `${prefix}-${Date.now()}-${counter}@example.test`;
}

export async function createTestEmployer(name = 'Test Employer') {
	return createUser(uniqueEmail('employer'), 'password123', 'employer', name);
}

export async function createTestCandidate(name = 'Test Candidate') {
	return createUser(uniqueEmail('candidate'), 'password123', 'candidate', name);
}

/** Wipe all app tables and the search index. Call between test files/suites for isolation. */
export async function resetDatabaseAndIndex() {
	await pool.query('TRUNCATE applications, jobs, sessions, users RESTART IDENTITY CASCADE');
	const index = meili.index(JOBS_INDEX);
	await index.deleteAllDocuments().waitTask();
}

/**
 * Wipe just jobs/applications (and the search index), leaving users intact.
 * Use this between cases within a describe block that shares a fixture
 * employer/candidate created in beforeAll.
 */
export async function resetJobsAndIndex() {
	await pool.query('TRUNCATE applications, jobs RESTART IDENTITY CASCADE');
	const index = meili.index(JOBS_INDEX);
	await index.deleteAllDocuments().waitTask();
}

/** Poll until a Meilisearch search for `query` returns at least one hit, or timeout. */
export async function waitForSearchable(query: string, timeoutMs = 5000) {
	const index = meili.index(JOBS_INDEX);
	const start = Date.now();
	while (Date.now() - start < timeoutMs) {
		const result = await index.search(query);
		if (result.hits.length > 0) return result;
		await new Promise((r) => setTimeout(r, 100));
	}
	throw new Error(`Timed out waiting for "${query}" to become searchable`);
}
