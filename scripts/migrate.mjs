// Standalone migration runner (no SvelteKit/$env needed, so it can run
// before `npm run build` / outside the Vite pipeline). Reads DATABASE_URL
// from the environment (loaded from a --env-file or the shell).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
	console.error('DATABASE_URL is not set.');
	process.exit(1);
}

const schemaPath = path.join(__dirname, '..', 'src', 'lib', 'server', 'schema.sql');
const sql = readFileSync(schemaPath, 'utf-8');

const client = new pg.Client({ connectionString });
await client.connect();
try {
	await client.query(sql);
	console.log(`Migration applied successfully against ${maskConnString(connectionString)}`);
} finally {
	await client.end();
}

function maskConnString(cs) {
	return cs.replace(/:\/\/([^:]+):[^@]+@/, '://$1:***@');
}
