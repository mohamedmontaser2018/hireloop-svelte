<script lang="ts">
	import type { ActionData } from './$types';
	let { form }: { form: ActionData } = $props();
</script>

<h1>Log in</h1>

<form method="POST" class="stacked card">
	{#if form?.error}
		<p class="error">{form.error}</p>
	{/if}
	<label>
		Email
		<input type="email" name="email" required />
	</label>
	<label>
		Password
		<input type="password" name="password" required />
	</label>
	<button type="submit">Log in</button>
	<p>No account yet? <a href="/register">Sign up</a></p>
</form>
