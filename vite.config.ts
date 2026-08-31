import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter()
		})
	],
	test: {
		environment: 'node',
		include: ['tests/**/*.test.ts'],
		setupFiles: ['tests/setup.ts'],
		testTimeout: 20000,
		hookTimeout: 20000,
		// Test files share one Postgres test DB and one Meilisearch test index;
		// running files sequentially avoids cross-file interference. The
		// intentional *in-test* concurrency (the duplicate-application race) is
		// unaffected by this — it uses Promise.all within a single test.
		fileParallelism: false
	}
});
