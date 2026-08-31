import { Meilisearch } from 'meilisearch';
import { env } from '$env/dynamic/private';

const host = env.MEILI_HOST ?? 'http://localhost:7700';
const apiKey = env.MEILI_MASTER_KEY;
export const JOBS_INDEX = env.MEILI_INDEX ?? 'jobs';

if (!apiKey) {
	throw new Error('MEILI_MASTER_KEY is not set. Copy .env.example to .env and fill it in.');
}

export const meili = new Meilisearch({ host, apiKey });

export interface JobDocument {
	id: string;
	title: string;
	company: string;
	description: string;
	location: string;
	remote: boolean;
	employment_type: string;
	salary_min: number | null;
	salary_max: number | null;
	status: 'open' | 'closed';
	employer_id: string;
	created_at: string; // ISO string; also mirrored as created_at_ts for sorting
	created_at_ts: number;
}

/**
 * Idempotent index setup. Safe to call on every server boot: Meilisearch
 * no-ops settings updates that already match, and creating an index that
 * already exists is a no-op too (returns the existing index).
 */
export async function ensureJobsIndex(): Promise<void> {
	try {
		await meili.getIndex(JOBS_INDEX);
	} catch {
		await meili.createIndex(JOBS_INDEX, { primaryKey: 'id' }).waitTask();
	}
	const index = meili.index(JOBS_INDEX);
	await index
		.updateSettings({
			searchableAttributes: ['title', 'company', 'location', 'description'],
			filterableAttributes: ['remote', 'location', 'employment_type', 'status', 'employer_id', 'salary_min', 'salary_max'],
			sortableAttributes: ['created_at_ts', 'salary_min', 'salary_max']
		})
		.waitTask();
}

function toDocument(job: {
	id: string;
	title: string;
	company: string;
	description: string;
	location: string;
	remote: boolean;
	employment_type: string;
	salary_min: number | null;
	salary_max: number | null;
	status: string;
	employer_id: string;
	created_at: string | Date;
}): JobDocument {
	const createdAt = new Date(job.created_at);
	return {
		id: job.id,
		title: job.title,
		company: job.company,
		description: job.description,
		location: job.location,
		remote: job.remote,
		employment_type: job.employment_type,
		salary_min: job.salary_min,
		salary_max: job.salary_max,
		status: job.status as 'open' | 'closed',
		employer_id: job.employer_id,
		created_at: createdAt.toISOString(),
		created_at_ts: createdAt.getTime()
	};
}

/**
 * Upsert a job into the search index. Used on both create and update:
 * Meilisearch's addDocuments is an upsert keyed on the primary key, so a
 * single function covers both sync cases correctly.
 */
export async function indexJob(job: Parameters<typeof toDocument>[0]): Promise<void> {
	const index = meili.index<JobDocument>(JOBS_INDEX);
	await index.addDocuments([toDocument(job)]).waitTask();
}

/** Remove a job from the search index. Used on delete (and on close, if desired). */
export async function removeJobFromIndex(jobId: string): Promise<void> {
	const index = meili.index<JobDocument>(JOBS_INDEX);
	await index.deleteDocument(jobId).waitTask();
}

export interface SearchFilters {
	remote?: boolean;
	location?: string;
	employmentType?: string;
	salaryMin?: number;
}

export interface SearchResult {
	hits: JobDocument[];
	estimatedTotalHits: number;
}

/** Search open jobs, applying candidate-facing filters. */
export async function searchJobs(query: string, filters: SearchFilters = {}): Promise<SearchResult> {
	const index = meili.index<JobDocument>(JOBS_INDEX);
	const filterClauses: string[] = ["status = 'open'"];
	if (filters.remote !== undefined) filterClauses.push(`remote = ${filters.remote}`);
	if (filters.location) filterClauses.push(`location = "${filters.location.replace(/"/g, '\\"')}"`);
	if (filters.employmentType) filterClauses.push(`employment_type = "${filters.employmentType.replace(/"/g, '\\"')}"`);
	if (filters.salaryMin !== undefined) filterClauses.push(`salary_max >= ${filters.salaryMin}`);

	const result = await index.search(query, {
		filter: filterClauses.join(' AND '),
		limit: 50
	});
	return { hits: result.hits, estimatedTotalHits: result.estimatedTotalHits ?? result.hits.length };
}
