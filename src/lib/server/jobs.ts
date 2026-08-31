import { pool } from './db';
import { indexJob, removeJobFromIndex } from './search';

export interface Job {
	id: string;
	employer_id: string;
	title: string;
	company: string;
	description: string;
	location: string;
	remote: boolean;
	employment_type: string;
	salary_min: number | null;
	salary_max: number | null;
	status: 'open' | 'closed';
	created_at: string;
	updated_at: string;
}

export interface JobInput {
	title: string;
	company: string;
	description: string;
	location: string;
	remote: boolean;
	employmentType: string;
	salaryMin: number | null;
	salaryMax: number | null;
}

/**
 * Create a job in Postgres (the source of truth), then push it into the
 * Meilisearch index. Postgres commits first; the index write happens after,
 * so a Meilisearch failure never leaves an orphaned/partial DB row. If the
 * index write itself fails, we surface the error to the caller (the job
 * still exists and can be re-synced), rather than silently pretending the
 * job is searchable when it is not.
 */
export async function createJob(employerId: string, input: JobInput): Promise<Job> {
	const result = await pool.query<Job>(
		`INSERT INTO jobs (employer_id, title, company, description, location, remote, employment_type, salary_min, salary_max)
		 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		 RETURNING *`,
		[
			employerId,
			input.title,
			input.company,
			input.description,
			input.location,
			input.remote,
			input.employmentType,
			input.salaryMin,
			input.salaryMax
		]
	);
	const job = result.rows[0];
	await indexJob(job);
	return job;
}

export async function updateJob(jobId: string, employerId: string, input: JobInput): Promise<Job | null> {
	const result = await pool.query<Job>(
		`UPDATE jobs
		 SET title = $1, company = $2, description = $3, location = $4, remote = $5,
		     employment_type = $6, salary_min = $7, salary_max = $8, updated_at = now()
		 WHERE id = $9 AND employer_id = $10
		 RETURNING *`,
		[
			input.title,
			input.company,
			input.description,
			input.location,
			input.remote,
			input.employmentType,
			input.salaryMin,
			input.salaryMax,
			jobId,
			employerId
		]
	);
	const job = result.rows[0] ?? null;
	if (job) await indexJob(job); // upsert keeps the index in sync with edits
	return job;
}

export async function setJobStatus(
	jobId: string,
	employerId: string,
	status: 'open' | 'closed'
): Promise<Job | null> {
	const result = await pool.query<Job>(
		`UPDATE jobs SET status = $1, updated_at = now() WHERE id = $2 AND employer_id = $3 RETURNING *`,
		[status, jobId, employerId]
	);
	const job = result.rows[0] ?? null;
	if (job) await indexJob(job);
	return job;
}

/**
 * Delete a job from Postgres, then remove it from the search index. Deleting
 * from Postgres first and the index second means a crash between the two
 * steps leaves a stale (but harmless, filtered by re-index later) search
 * hit rather than a search-visible job whose detail page 404s.
 */
export async function deleteJob(jobId: string, employerId: string): Promise<boolean> {
	const result = await pool.query(`DELETE FROM jobs WHERE id = $1 AND employer_id = $2`, [
		jobId,
		employerId
	]);
	const deleted = (result.rowCount ?? 0) > 0;
	if (deleted) await removeJobFromIndex(jobId);
	return deleted;
}

export async function getJobById(jobId: string): Promise<Job | null> {
	const result = await pool.query<Job>(`SELECT * FROM jobs WHERE id = $1`, [jobId]);
	return result.rows[0] ?? null;
}

export async function listJobsForEmployer(employerId: string): Promise<Job[]> {
	const result = await pool.query<Job>(
		`SELECT * FROM jobs WHERE employer_id = $1 ORDER BY created_at DESC`,
		[employerId]
	);
	return result.rows;
}
