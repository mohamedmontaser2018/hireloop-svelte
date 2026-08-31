# HireLoop

A job board built on SvelteKit, real PostgreSQL, and a real self-hosted
Meilisearch instance. Employers post listings, candidates get instant,
typo-tolerant search and apply once per job — no duplicates, even under
concurrent submissions.

## The two design decisions that matter

### 1. Postgres is the source of truth; Meilisearch is a synced projection

Job data lives in Postgres. Meilisearch never gets a write directly from a
form — every create, update, and delete goes through `src/lib/server/jobs.ts`,
which writes to Postgres first and then pushes the result into the search
index (`src/lib/server/search.ts`):

- **Create / update** → `indexJob()` calls Meilisearch's `addDocuments`,
  which is an *upsert* keyed on the job's `id`. One function correctly
  handles both cases — a naive implementation that only wires up "create"
  and forgets "update" is the most common half-finished version of this
  pattern, and it silently rots the search index the moment an employer
  edits a listing.
- **Delete** → `removeJobFromIndex()` explicitly calls `deleteDocument`.
  Deleting the Postgres row is not enough on its own; without this step the
  listing would keep showing up in search forever, dangling behind a 404.
- **Ordering matters**: Postgres commits *before* the index write. If the
  index write fails, the app already has a durable, correct row it can
  re-sync later — the alternative order risks a search-visible job that
  doesn't actually exist. This is an accepted-eventual-consistency
  dual-write, not a distributed transaction; the tests below confirm it
  converges correctly on every mutation path in practice, and the boot
  hook (`ensureJobsIndex` in `hooks.server.ts`) makes index/settings setup
  idempotent so the app can't come up pointing at a missing or misconfigured
  index.

Search relevance itself is just Meilisearch's defaults, applied correctly:
`title`/`company`/`location`/`description` are searchable in that priority
order, so a query matching the job **title** outranks the same query only
appearing in the description (Meilisearch's attribute-ranking rule) —
exercised directly in `tests/search.test.ts`. Typo tolerance ("enginer" →
"Engineer") is Meilisearch's built-in fuzzy matching, not any custom logic.
Filters (`remote`, `location`, `employment_type`, salary) are Meilisearch
`filterableAttributes`, combined with a hard `status = 'open'` clause so
closed listings never surface in candidate search regardless of query.

### 2. "One application per candidate per job" is enforced by a database constraint, not application logic

`applications` has:

```sql
UNIQUE (job_id, candidate_id)
```

`applyToJob()` in `src/lib/server/applications.ts` does **not** check
"has this candidate already applied?" before inserting. A check-then-insert
is exactly the shape that loses a race: two concurrent requests can both
pass the check before either commits the insert. Instead, the function
always attempts the `INSERT`, and Postgres itself guarantees that only one
of two concurrent inserts for the same `(job_id, candidate_id)` pair can
succeed — that's what the unique index is for, and it holds regardless of
how the two requests happen to be scheduled. The losing insert raises a
`23505 unique_violation`, which is caught and turned into a typed
`{ status: 'duplicate' }` result — surfaced to the browser as a clean
`409` with a friendly message, never an unhandled `500`.

`tests/applications.test.ts` fires genuinely concurrent requests
(`Promise.all`, no `await` between them, real separate pool connections)
against a real Postgres instance and asserts exactly one row lands — up to
a 10-way simultaneous burst — which a mutex, an in-process lock, or a
"check before insert" guard would not survive under multiple app instances
or connection pool workers, but a database constraint does by construction.

## Stack

- **SvelteKit** (Svelte 5 runes) — server routes / form actions as the
  entire backend, SSR pages, no separate API server.
- **PostgreSQL** — `pg` driver, hand-written SQL (no ORM), schema in
  `src/lib/server/schema.sql`.
- **Meilisearch** — self-hosted, single binary, master-key auth.
- **Sessions** — hand-rolled cookie sessions backed by a `sessions` table
  (bcrypt-hashed passwords via `bcryptjs`), not a third-party auth library —
  simple enough that owning it directly is clearer than a dependency.
- **Vitest** — integration tests run against a real Postgres test database
  and a real (separately-namespaced) Meilisearch index, not mocks.

## Project layout

```
src/lib/server/
  db.ts            Postgres pool + unique-violation helper
  schema.sql        applied by scripts/migrate.mjs
  auth.ts           password hashing, session create/verify
  jobs.ts           create/update/delete a job (Postgres + search sync)
  applications.ts    race-safe apply logic
  search.ts         Meilisearch index settings, sync, and search
  jobForm.ts         shared job-form parsing/validation
src/routes/
  jobs/, jobs/[id]/                 candidate-facing search + apply
  employer/jobs/...                  employer CRUD + applicant lists
  login/, register/, logout/         auth
tests/
  search.test.ts       typo tolerance, ranking, filters, index sync
  applications.test.ts  sequential + concurrent duplicate-application races
```

## Running it locally

### 1. Meilisearch

Run a Meilisearch instance with a master key you generate yourself (a random
string — `openssl rand -hex 32` works). Never commit the key value; it's
supplied only via the `MEILI_MASTER_KEY` environment variable.

```sh
./meilisearch --http-addr 0.0.0.0:7700 --master-key "<your-generated-key>"
```

### 2. PostgreSQL

Create a dedicated role and two databases (one for dev, one for tests):

```sql
CREATE ROLE hireloop WITH LOGIN PASSWORD '<your-password>';
CREATE DATABASE hireloop OWNER hireloop;
CREATE DATABASE hireloop_test OWNER hireloop;
```

### 3. Configure environment

```sh
cp .env.example .env
# fill in DATABASE_URL, MEILI_HOST, MEILI_MASTER_KEY
cp .env.example .env.test
# same, but DATABASE_URL pointing at hireloop_test and a distinct MEILI_INDEX
# (e.g. jobs_test) so test runs never touch your dev search index
```

### 4. Install, migrate, test, build, run

```sh
npm install
npm run db:migrate        # applies schema.sql to the dev database
npm run db:migrate:test   # applies schema.sql to the test database
npm test                  # real integration tests against Postgres + Meilisearch
npm run build
npm run preview           # boots the production build (adapter-node)
```

`npm run preview` needs `PORT`, `HOST`, and `ORIGIN` set appropriately for
your environment (adapter-node does not infer its own origin from the
incoming `Host` header, by design — that header is attacker-controlled).

## What was simplified from a "real" production build

- **Dual-write consistency**: the Postgres → Meilisearch sync is
  best-effort-after-commit, not transactional (no outbox/CDC pipeline). For
  a portfolio-scale app this is the right tradeoff — it's simple, it's
  correct on the happy path (which the tests exercise directly, including
  update and delete), and a dropped index write leaves a recoverable
  Postgres row rather than a phantom search result.
- **Sessions** are a simple bearer-token-in-cookie table rather than a
  full auth framework (rotation, device tracking, etc.) — sufficient for
  demonstrating role-gated routes without extra dependency surface.
