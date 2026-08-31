<script lang="ts">
	import favicon from '$lib/assets/favicon.svg';
	import '$lib/styles/app.css';

	let { children, data } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>HireLoop</title>
</svelte:head>

<header class="site">
	<nav>
		<a class="brand" href="/">HireLoop</a>
		<a href="/jobs">Find jobs</a>
		{#if data.user?.role === 'employer'}
			<a href="/employer/jobs">My listings</a>
			<a href="/employer/jobs/new">Post a job</a>
		{/if}
		{#if data.user}
			<span>{data.user.name}</span>
			<form method="POST" action="/logout" style="margin:0">
				<button type="submit" class="secondary">Log out</button>
			</form>
		{:else}
			<a href="/login">Log in</a>
			<a href="/register">Sign up</a>
		{/if}
	</nav>
</header>

<main class="container">
	{@render children()}
</main>
