<script lang="ts">
	import type { ActionData } from './$types';
	let { form }: { form: ActionData } = $props();
</script>

<h1>Create an account</h1>

<form method="POST" class="stacked card">
	{#if form?.error}
		<p class="error">{form.error}</p>
	{/if}
	<label>
		Full name
		<input name="name" required />
	</label>
	<label>
		Email
		<input type="email" name="email" required />
	</label>
	<label>
		Password
		<input type="password" name="password" minlength="8" required />
	</label>
	<label>
		I am a...
		<select name="role" required>
			<option value="candidate">Candidate — looking for jobs</option>
			<option value="employer">Employer — hiring</option>
		</select>
	</label>
	<button type="submit">Sign up</button>
	<p>Already have an account? <a href="/login">Log in</a></p>
</form>
