import { beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { pool } from '../src/lib/server/db';
import { ensureJobsIndex } from '../src/lib/server/search';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

beforeAll(async () => {
	const schema = readFileSync(
		path.join(__dirname, '..', 'src', 'lib', 'server', 'schema.sql'),
		'utf-8'
	);
	await pool.query(schema);
	await ensureJobsIndex();
}, 30000);
