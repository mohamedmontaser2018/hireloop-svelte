<script lang="ts">
	import type { ActionData } from './$types';
	let { form }: { form: ActionData } = $props();
</script>

<h1>Post a job</h1>

<form method="POST" class="stacked card" style="max-width:640px">
	{#if form?.error}
		<p class="error">{form.error}</p>
	{/if}
	<label>
		Title
		<input name="title" required />
	</label>
	<label>
		Company
		<input name="company" required />
	</label>
	<label>
		Location
		<input name="location" placeholder="e.g. Cairo, Egypt" required />
	</label>
	<label style="flex-direction:row; align-items:center; gap:0.4rem;">
		<input type="checkbox" name="remote" value="true" style="width:auto" />
		Remote position
	</label>
	<label>
		Employment type
		<select name="employmentType">
			<option value="full-time">Full-time</option>
			<option value="part-time">Part-time</option>
			<option value="contract">Contract</option>
			<option value="internship">Internship</option>
		</select>
	</label>
	<div style="display:flex; gap:0.6rem;">
		<label style="flex:1">
			Min salary (USD)
			<input type="number" name="salaryMin" />
		</label>
		<label style="flex:1">
			Max salary (USD)
			<input type="number" name="salaryMax" />
		</label>
	</div>
	<label>
		Description
		<textarea name="description" required></textarea>
	</label>
	<button type="submit">Publish listing</button>
</form>
