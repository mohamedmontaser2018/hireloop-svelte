<script lang="ts">
	import type { PageServerData, ActionData } from './$types';
	let { data, form }: { data: PageServerData; form: ActionData } = $props();
	let job = $derived(data.job);
	let employmentType = $state(data.job.employment_type);
</script>

<h1>Edit listing</h1>

<div class="card" style="max-width:640px">
	{#if form?.error}
		<p class="error">{form.error}</p>
	{/if}
	{#if form?.success}
		<p class="success">Saved.</p>
	{/if}

	<form method="POST" action="?/update" class="stacked">
		<label>
			Title
			<input name="title" value={job.title} required />
		</label>
		<label>
			Company
			<input name="company" value={job.company} required />
		</label>
		<label>
			Location
			<input name="location" value={job.location} required />
		</label>
		<label style="flex-direction:row; align-items:center; gap:0.4rem;">
			<input type="checkbox" name="remote" value="true" checked={job.remote} style="width:auto" />
			Remote position
		</label>
		<label>
			Employment type
			<select name="employmentType" bind:value={employmentType}>
				<option value="full-time">Full-time</option>
				<option value="part-time">Part-time</option>
				<option value="contract">Contract</option>
				<option value="internship">Internship</option>
			</select>
		</label>
		<div style="display:flex; gap:0.6rem;">
			<label style="flex:1">
				Min salary (USD)
				<input type="number" name="salaryMin" value={job.salary_min ?? ''} />
			</label>
			<label style="flex:1">
				Max salary (USD)
				<input type="number" name="salaryMax" value={job.salary_max ?? ''} />
			</label>
		</div>
		<label>
			Description
			<textarea name="description" required>{job.description}</textarea>
		</label>
		<button type="submit">Save changes</button>
	</form>

	<hr style="border-color:var(--border); margin:1.25rem 0;" />

	<div style="display:flex; gap:0.6rem;">
		<form method="POST" action="?/toggleStatus">
			<input type="hidden" name="status" value={job.status === 'open' ? 'closed' : 'open'} />
			<button type="submit" class="secondary">
				{job.status === 'open' ? 'Close listing' : 'Reopen listing'}
			</button>
		</form>
		<form
			method="POST"
			action="?/delete"
			onsubmit={(e) => {
				if (!confirm('Delete this listing permanently?')) e.preventDefault();
			}}
		>
			<button type="submit" class="danger">Delete listing</button>
		</form>
	</div>
</div>
