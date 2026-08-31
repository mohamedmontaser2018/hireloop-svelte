import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createJob, updateJob, deleteJob, type JobInput } from '../src/lib/server/jobs';
import { searchJobs } from '../src/lib/server/search';
import {
	createTestEmployer,
	resetDatabaseAndIndex,
	resetJobsAndIndex,
	waitForSearchable
} from './helpers';

function job(overrides: Partial<JobInput> = {}): JobInput {
	return {
		title: 'Software Engineer',
		company: 'Acme Corp',
		description: 'Build things.',
		location: 'Cairo',
		remote: false,
		employmentType: 'full-time',
		salaryMin: 60000,
		salaryMax: 90000,
		...overrides
	};
}

describe('search relevance and index sync (real Meilisearch + Postgres)', () => {
	let employerId: string;

	beforeAll(async () => {
		await resetDatabaseAndIndex();
		const employer = await createTestEmployer();
		employerId = employer.id;
	});

	afterAll(async () => {
		await resetDatabaseAndIndex();
	});

	it('finds a job through a misspelled query (typo tolerance)', async () => {
		await createJob(
			employerId,
			job({ title: 'Senior Backend Engineer', description: 'Work on distributed systems.' })
		);

		const result = await searchJobs('enginer'); // misspelling of "engineer"
		expect(result.hits.some((h) => h.title === 'Senior Backend Engineer')).toBe(true);
	});

	it('ranks a title match above a description-only match for the same query', async () => {
		await resetJobsAndIndex();
		await createJob(
			employerId,
			job({
				title: 'Platform Engineer',
				description: 'Own our infrastructure.',
				location: 'Giza'
			})
		);
		await createJob(
			employerId,
			job({
				title: 'Customer Success Manager',
				description: 'Work closely with our engineer teams to relay feedback.',
				location: 'Alexandria'
			})
		);

		const result = await searchJobs('engineer');
		expect(result.hits.length).toBeGreaterThanOrEqual(2);
		const titleMatchIndex = result.hits.findIndex((h) => h.title === 'Platform Engineer');
		const descMatchIndex = result.hits.findIndex((h) => h.title === 'Customer Success Manager');
		expect(titleMatchIndex).toBeGreaterThanOrEqual(0);
		expect(descMatchIndex).toBeGreaterThanOrEqual(0);
		expect(titleMatchIndex).toBeLessThan(descMatchIndex);
	});

	it('filters by remote:true and excludes on-site jobs', async () => {
		await resetJobsAndIndex();
		await createJob(employerId, job({ title: 'Remote Designer', remote: true }));
		await createJob(employerId, job({ title: 'Onsite Designer', remote: false }));

		const result = await searchJobs('Designer', { remote: true });
		const titles = result.hits.map((h) => h.title);
		expect(titles).toContain('Remote Designer');
		expect(titles).not.toContain('Onsite Designer');
	});

	it('makes a newly created job searchable', async () => {
		await resetJobsAndIndex();
		await createJob(employerId, job({ title: 'Freshly Created Role' }));

		const result = await waitForSearchable('Freshly Created Role');
		expect(result.hits.some((h) => h.title === 'Freshly Created Role')).toBe(true);
	});

	it('reflects an update in the search index', async () => {
		await resetJobsAndIndex();
		const created = await createJob(employerId, job({ title: 'Junior Analyst' }));
		await updateJob(created.id, employerId, job({ title: 'Senior Analyst' }));

		const updated = await waitForSearchable('Senior Analyst');
		expect(updated.hits.some((h) => h.title === 'Senior Analyst')).toBe(true);

		// Exactly one document for this job id — an update must upsert, not duplicate.
		const all = await searchJobs('Analyst');
		const matchesForThisJob = all.hits.filter((h) => h.id === created.id);
		expect(matchesForThisJob).toHaveLength(1);
		expect(matchesForThisJob[0].title).toBe('Senior Analyst');
	});

	it('removes a deleted job from search results', async () => {
		await resetJobsAndIndex();
		const created = await createJob(employerId, job({ title: 'Temporary Role' }));
		await waitForSearchable('Temporary Role');

		await deleteJob(created.id, employerId);

		// Give the delete task a moment, then confirm it no longer appears.
		let hits = (await searchJobs('Temporary Role')).hits;
		const start = Date.now();
		while (hits.some((h) => h.id === created.id) && Date.now() - start < 5000) {
			await new Promise((r) => setTimeout(r, 100));
			hits = (await searchJobs('Temporary Role')).hits;
		}
		expect(hits.some((h) => h.id === created.id)).toBe(false);
	});
});
