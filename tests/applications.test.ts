import { describe, it, expect, beforeEach } from 'vitest';
import { pool } from '../src/lib/server/db';
import { createJob } from '../src/lib/server/jobs';
import { applyToJob } from '../src/lib/server/applications';
import { createTestEmployer, createTestCandidate, resetDatabaseAndIndex } from './helpers';

async function makeJob(employerId: string) {
	return createJob(employerId, {
		title: 'Race Condition Tester',
		company: 'Acme Corp',
		description: 'n/a',
		location: 'Remote',
		remote: true,
		employmentType: 'full-time',
		salaryMin: null,
		salaryMax: null
	});
}

describe('one application per candidate per job (race safety)', () => {
	beforeEach(async () => {
		await resetDatabaseAndIndex();
	});

	it('applying twice sequentially: second attempt is a clean duplicate, not an error', async () => {
		const employer = await createTestEmployer();
		const candidate = await createTestCandidate();
		const job = await makeJob(employer.id);

		const first = await applyToJob(job.id, candidate.id);
		const second = await applyToJob(job.id, candidate.id);

		expect(first.status).toBe('created');
		expect(second.status).toBe('duplicate');

		const count = await pool.query('SELECT COUNT(*)::int AS n FROM applications WHERE job_id = $1', [
			job.id
		]);
		expect(count.rows[0].n).toBe(1);
	});

	it('two truly concurrent apply requests for the same candidate+job produce exactly one row', async () => {
		const employer = await createTestEmployer();
		const candidate = await createTestCandidate();
		const job = await makeJob(employer.id);

		// Fire both at once — no await between them — to genuinely race two
		// separate pool connections against the same INSERT.
		const [resultA, resultB] = await Promise.all([
			applyToJob(job.id, candidate.id),
			applyToJob(job.id, candidate.id)
		]);

		const statuses = [resultA.status, resultB.status].sort();
		expect(statuses).toEqual(['created', 'duplicate']);

		const count = await pool.query('SELECT COUNT(*)::int AS n FROM applications WHERE job_id = $1', [
			job.id
		]);
		expect(count.rows[0].n).toBe(1);
	});

	it('holds under a higher-concurrency burst (10 simultaneous attempts)', async () => {
		const employer = await createTestEmployer();
		const candidate = await createTestCandidate();
		const job = await makeJob(employer.id);

		const results = await Promise.all(
			Array.from({ length: 10 }, () => applyToJob(job.id, candidate.id))
		);

		const created = results.filter((r) => r.status === 'created');
		const duplicate = results.filter((r) => r.status === 'duplicate');
		expect(created).toHaveLength(1);
		expect(duplicate).toHaveLength(9);

		const count = await pool.query('SELECT COUNT(*)::int AS n FROM applications WHERE job_id = $1', [
			job.id
		]);
		expect(count.rows[0].n).toBe(1);
	});

	it('different candidates can both apply to the same job', async () => {
		const employer = await createTestEmployer();
		const candidateA = await createTestCandidate('Candidate A');
		const candidateB = await createTestCandidate('Candidate B');
		const job = await makeJob(employer.id);

		const [resultA, resultB] = await Promise.all([
			applyToJob(job.id, candidateA.id),
			applyToJob(job.id, candidateB.id)
		]);

		expect(resultA.status).toBe('created');
		expect(resultB.status).toBe('created');

		const count = await pool.query('SELECT COUNT(*)::int AS n FROM applications WHERE job_id = $1', [
			job.id
		]);
		expect(count.rows[0].n).toBe(2);
	});
});
