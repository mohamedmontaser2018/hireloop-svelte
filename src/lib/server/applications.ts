import { pool, isUniqueViolation } from './db';

export interface Application {
	id: string;
	job_id: string;
	candidate_id: string;
	created_at: string;
}

export type ApplyResult =
	| { status: 'created'; application: Application }
	| { status: 'duplicate' };

/**
 * Apply to a job. Race-safety comes entirely from the UNIQUE (job_id,
 * candidate_id) constraint in Postgres (see schema.sql) — not from any
 * check-then-insert logic in this function, which would still race under
 * true concurrency. Two simultaneous calls with the same jobId/candidateId
 * both attempt the INSERT; Postgres guarantees only one can commit, and the
 * loser raises a 23505 unique_violation, which we catch here and turn into
 * a typed { status: 'duplicate' } result instead of letting it bubble up
 * as an unhandled 500.
 */
export async function applyToJob(jobId: string, candidateId: string): Promise<ApplyResult> {
	try {
		const result = await pool.query<Application>(
			`INSERT INTO applications (job_id, candidate_id) VALUES ($1, $2) RETURNING *`,
			[jobId, candidateId]
		);
		return { status: 'created', application: result.rows[0] };
	} catch (err) {
		if (isUniqueViolation(err)) {
			return { status: 'duplicate' };
		}
		throw err;
	}
}

export async function hasApplied(jobId: string, candidateId: string): Promise<boolean> {
	const result = await pool.query(
		`SELECT 1 FROM applications WHERE job_id = $1 AND candidate_id = $2`,
		[jobId, candidateId]
	);
	return (result.rowCount ?? 0) > 0;
}

export interface Applicant {
	id: string;
	candidate_id: string;
	candidate_name: string;
	candidate_email: string;
	created_at: string;
}

export async function listApplicantsForJob(jobId: string): Promise<Applicant[]> {
	const result = await pool.query<Applicant>(
		`SELECT a.id, a.candidate_id, u.name AS candidate_name, u.email AS candidate_email, a.created_at
		 FROM applications a
		 JOIN users u ON u.id = a.candidate_id
		 WHERE a.job_id = $1
		 ORDER BY a.created_at ASC`,
		[jobId]
	);
	return result.rows;
}

export async function countApplicationsForJob(jobId: string): Promise<number> {
	const result = await pool.query(`SELECT COUNT(*)::int AS count FROM applications WHERE job_id = $1`, [
		jobId
	]);
	return result.rows[0].count;
}
