<script lang="ts">
	import type { PageServerData } from './$types';
	let { data }: { data: PageServerData } = $props();
</script>

<a href="/employer/jobs">&larr; My listings</a>
<h1>Applicants for {data.job.title}</h1>

{#if data.applicants.length === 0}
	<div class="empty-state">No applicants yet.</div>
{:else}
	<table class="card">
		<thead>
			<tr>
				<th>Name</th>
				<th>Email</th>
				<th>Applied</th>
			</tr>
		</thead>
		<tbody>
			{#each data.applicants as applicant (applicant.id)}
				<tr>
					<td>{applicant.candidate_name}</td>
					<td>{applicant.candidate_email}</td>
					<td>{new Date(applicant.created_at).toLocaleString()}</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/if}
