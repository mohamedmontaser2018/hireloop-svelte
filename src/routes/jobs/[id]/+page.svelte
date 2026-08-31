<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageServerData, ActionData } from './$types';
	let { data, form }: { data: PageServerData; form: ActionData } = $props();

	let applied = $state(data.alreadyApplied);
	$effect(() => {
		if (form?.success) applied = true;
		if (form?.duplicate) applied = true;
	});
</script>

<a href="/jobs">&larr; Back to search</a>

<div class="card" style="margin-top:1rem;">
	<h1>{data.job.title}</h1>
	<div class="job-meta" style="margin-bottom:1rem;">
		<span>{data.job.company}</span>
		<span>{data.job.location}</span>
		{#if data.job.remote}<span class="tag">Remote</span>{/if}
		<span class="tag">{data.job.employment_type}</span>
		{#if data.job.status === 'closed'}<span class="tag" style="background:#3a1f22; color:#ff8c8c;">Closed</span>{/if}
	</div>

	<p style="white-space:pre-wrap">{data.job.description}</p>

	{#if form?.error}
		<p class={form.duplicate ? 'success' : 'error'}>{form.error}</p>
	{/if}

	{#if applied}
		<p class="success">You've applied to this job.</p>
	{:else if data.job.status === 'closed'}
		<p style="color:var(--text-dim)">This listing is closed.</p>
	{:else}
		<form method="POST" action="?/apply" use:enhance>
			<button type="submit">Apply now</button>
		</form>
	{/if}
</div>
