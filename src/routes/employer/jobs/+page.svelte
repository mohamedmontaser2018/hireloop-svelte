<script lang="ts">
	import type { PageServerData } from './$types';
	let { data }: { data: PageServerData } = $props();
</script>

<h1>My listings</h1>
<p><a class="btn" href="/employer/jobs/new">+ Post a job</a></p>

{#if data.jobs.length === 0}
	<div class="empty-state">You haven't posted any jobs yet.</div>
{/if}

{#each data.jobs as job (job.id)}
	<div class="job-card">
		<h3>{job.title}</h3>
		<div class="job-meta">
			<span>{job.company}</span>
			<span>{job.location}</span>
			<span class="tag">{job.status}</span>
		</div>
		<div style="margin-top:0.6rem; display:flex; gap:0.6rem;">
			<a class="btn secondary" href={`/employer/jobs/${job.id}/edit`}>Edit</a>
			<a class="btn secondary" href={`/employer/jobs/${job.id}/applicants`}>Applicants</a>
			<a class="btn secondary" href={`/jobs/${job.id}`}>View public page</a>
		</div>
	</div>
{/each}
