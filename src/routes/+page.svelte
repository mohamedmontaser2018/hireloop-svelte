<script lang="ts">
	let q = $state('');
</script>

<section class="card" style="text-align:center; padding:3rem 1.5rem;">
	<h1>Find your next role</h1>
	<p style="color:var(--text-dim)">
		Typo-tolerant, instant search over real job listings, powered by Meilisearch.
	</p>
	<form method="GET" action="/jobs" style="display:flex; gap:0.5rem; justify-content:center; margin-top:1.5rem;">
		<input
			name="q"
			bind:value={q}
			placeholder="Try &quot;enginer&quot; (typo intended)"
			style="min-width:320px"
		/>
		<button type="submit">Search jobs</button>
	</form>
</section>
