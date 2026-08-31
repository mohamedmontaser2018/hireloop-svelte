-- HireLoop schema. Applied idempotently by scripts/migrate.ts.

CREATE TABLE IF NOT EXISTS users (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	email TEXT UNIQUE NOT NULL,
	password_hash TEXT NOT NULL,
	role TEXT NOT NULL CHECK (role IN ('candidate', 'employer')),
	name TEXT NOT NULL,
	created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
	id TEXT PRIMARY KEY,
	user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
	expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS jobs (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	employer_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
	title TEXT NOT NULL,
	company TEXT NOT NULL,
	description TEXT NOT NULL,
	location TEXT NOT NULL,
	remote BOOLEAN NOT NULL DEFAULT false,
	employment_type TEXT NOT NULL DEFAULT 'full-time',
	salary_min INTEGER,
	salary_max INTEGER,
	status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
	created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_jobs_employer ON jobs (employer_id);

-- The unique constraint below is the entire correctness guarantee behind
-- "one application per candidate per job": Postgres enforces it atomically
-- at the storage layer, so two concurrent INSERTs racing for the same
-- (job_id, candidate_id) pair can never both succeed, no matter how the
-- application code is scheduled.
CREATE TABLE IF NOT EXISTS applications (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	job_id UUID NOT NULL REFERENCES jobs (id) ON DELETE CASCADE,
	candidate_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
	created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
	UNIQUE (job_id, candidate_id)
);

CREATE INDEX IF NOT EXISTS idx_applications_job ON applications (job_id);
CREATE INDEX IF NOT EXISTS idx_applications_candidate ON applications (candidate_id);
