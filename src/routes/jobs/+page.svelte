<script lang="ts">
	import type { PageServerData } from './$types';
	let { data }: { data: PageServerData } = $props();

	function salaryLabel(min: number | null, max: number | null) {
		if (!min && !max) return null;
		if (min && max) return `$${min.toLocaleString()} – $${max.toLocaleString()}`;
		return `$${(min ?? max)!.toLocaleString()}+`;
	}
</script>

<h1>Find jobs</h1>

<form method="GET" class="search-form card">
	<label style="flex:2">
		Keywords
		<input name="q" value={data.query} placeholder="e.g. software engineer" />
	</label>
	<label>
		Location
		<input name="location" value={data.location} placeholder="e.g. Cairo" />
	</label>
	<label>
		Min salary
		<input name="salaryMin" type="number" value={data.salaryMin} placeholder="e.g. 60000" />
	</label>
	<label style="flex-direction:row; align-items:center; gap:0.4rem;">
		<input type="checkbox" name="remote" value="true" checked={data.remote} style="width:auto" />
		Remote only
	</label>
	<button type="submit" style="align-self:flex-end">Search</button>
</form>

<p style="color:var(--text-dim)">{data.total} result{data.total === 1 ? '' : 's'}</p>

{#if data.hits.length === 0}
	<div class="empty-state">No jobs match your search.</div>
{/if}

{#each data.hits as job (job.id)}
	<a class="job-card" href={`/jobs/${job.id}`}>
		<h3>{job.title}</h3>
		<div>{job.company} · {job.location}</div>
		<div class="job-meta">
			{#if job.remote}<span class="tag">Remote</span>{/if}
			<span class="tag">{job.employment_type}</span>
			{#if salaryLabel(job.salary_min, job.salary_max)}
				<span>{salaryLabel(job.salary_min, job.salary_max)}</span>
			{/if}
		</div>
	</a>
{/each}
