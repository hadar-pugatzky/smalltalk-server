# Smalltalk server Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Change 2026-12-16 (user):** no monorepo. Two private repos `hadar-pugatzky/smalltalk-client` (old
> `smalltalk` repo renamed, original history, files at root) and `hadar-pugatzky/smalltalk-server`, linked by a GitHub
> Project "smalltalk"; local folders `~/Projects/smalltalk/smalltalk-{client,server}`. Read `client/` below as the
> client repo root and `server/` as the server repo root. Task 1's monorepo steps were replaced by that setup.

**Goal:** Move the client into a private `hadar-pugatzky/smalltalk` monorepo next to a new NestJS + MongoDB server
that serves `/api/bootstrap` and `/api/capsules` from seeded Mongo data, with media in its own `attachments`
collection.

**Architecture:** Existing repo history is kept; its files move into `client/` on both branches; `server/` is added.
The server seeds Mongo by running the client's existing corpus generators (moved verbatim), splitting media out into
`attachments`; `/api/bootstrap` joins it back so the JSON is byte-for-byte what the mock produced. The client drops its
interceptor and proxies `/api` to the server.

**Tech Stack:** NestJS 11, Mongoose 8 (`@nestjs/mongoose`), MongoDB Community (Homebrew), Jest + supertest, Angular 19.

**Spec:** `docs/superpowers/specs/2026-12-16-smalltalk-server-design.md`

## Global Constraints

- Repo: `github.com/hadar-pugatzky/smalltalk`, **private**; local path `~/Projects/smalltalk/`; only remote is `origin`
  → that repo. No pushes to `michal2315/small`.
- Branches `main` and `feat-client-v1` both carry the `client/` move. Work happens on `feat-client-v1`.
- Mongo: `mongodb://localhost:27017/smalltalk` (`MONGO_URI`), server `PORT=3000`, global prefix `api`.
- Server code rules (Buster server CLAUDE.md): strict TS, no `any` outside `seed/generators/` (`// @ts-nocheck`),
  `type` not `interface`, explicit access modifiers, `_` private prefix, `is` booleans, UPPER_SNAKE consts in
  `consts/`, no `let`/`for`/`while`, braced `if`, kebab-case file names, full-word names.
- Prettier: `semi: true`, `singleQuote: true`, `trailingComma: "all"`, `printWidth: 120`, `tabWidth: 2`,
  `arrowParens: "always"`.
- Client rules stay as in `client/CLAUDE.md` (no `.spec.ts` in the client).
- Ask the user before every commit/push (user memory rule) — the commit steps below are "propose commit, commit on yes".

## Review Focus

- `/api/bootstrap` must deep-equal what `buildCorpus()` returns the same day — including messages without media (no
  stray `attach: undefined`/`attachId` keys) and chats with an empty gallery. Test in Task 4.
- Two attachments must never collide on `id` (message `att_<msgId>` vs gallery ids). Unique index + test in Task 3.
- `/api/capsules?q=` with empty, whitespace, `_`-separated and mixed-case queries must rank like today. Test in Task 4.
- Server started with Mongo down / empty DB: bootstrap returns 503 with a clear message, not a crash or an empty
  corpus. Test in Task 4.
- Client loaded with the server not running: the boot error surfaces (no silent blank app). Manual check in Task 5.

---

### Task 1: Monorepo, GitHub repo, MongoDB

**Files:**
- Move: every tracked file of `~/Projects/small` → `client/` (both branches)
- Create: `CLAUDE.md`, `README.md`, `.gitignore` (root), `docs/superpowers/specs/2026-12-16-smalltalk-server-design.md`,
  `docs/superpowers/plans/2026-12-16-smalltalk-server.md` (from scratchpad)
- Move: `client/docs/superpowers/*` → root `docs/superpowers/` (keep history via `git mv`)

- [ ] **Step 1:** `brew tap mongodb/brew && brew install mongodb-community && brew services start mongodb-community`.
  Verify: `mongosh --quiet --eval 'db.runCommand({ping:1}).ok'` prints `1`.
- [ ] **Step 2:** `git clone ~/Projects/small ~/Projects/smalltalk` (fresh clone, original untouched as backup). In it,
  on `main`: `git mv` all top-level entries into `client/`, commit `chore: move client into client/`. Same on
  `feat-client-v1` (checkout, repeat, commit). Verify `git log --follow client/src/main.ts` shows old history.
- [ ] **Step 3:** On `feat-client-v1`: move docs to root, add root `CLAUDE.md` (what Smalltalk is per user memory
  "personal aggregator", layout `client/` + `server/`, "read each sub-project's CLAUDE.md", how to run Mongo +
  server + client), root `README.md`, root `.gitignore` (`node_modules`, `dist`, `.env`). Propose commit.
- [ ] **Step 4:** `git remote remove origin`; `gh repo create hadar-pugatzky/smalltalk --private --source . --remote origin`;
  `git push -u origin main feat-client-v1` (after user OK). Verify `gh repo view hadar-pugatzky/smalltalk --json visibility`
  → `PRIVATE`; `git remote -v` shows only the new repo.
- [ ] **Step 5:** Copy Claude memory dir `~/.claude/projects/-Users-hadarpugatzky-Projects-small/memory/` to
  `~/.claude/projects/-Users-hadarpugatzky-Projects-smalltalk/memory/`; update the branch/remote memory to the new repo.

### Task 2: Server scaffold

**Files:**
- Create: `server/` via `npx @nestjs/cli new server --package-manager npm --skip-git --strict`
- Create: `server/.prettierrc`, `server/.env.example`, `server/.env` (gitignored), `server/CLAUDE.md`
- Modify: `server/src/main.ts`, `server/src/app.module.ts`
- Delete: Nest's sample `app.controller*`, `app.service.ts`

**Interfaces:**
- Produces: `AppModule` importing `ConfigModule.forRoot({ isGlobal: true })` and
  `MongooseModule.forRootAsync` reading `MONGO_URI`; `main.ts` sets `app.setGlobalPrefix('api')`, listens on `PORT`.
- Produces: `server/src/shared/repositories/base.repository.ts`:
  `abstract class BaseRepository<T> { constructor(protected readonly _model: Model<T>); findAll(filter?: FilterQuery<T>): Promise<T[]>; replaceAll(docs: T[]): Promise<void> }`
  — `findAll` uses `.lean()` and projection `{ _id: 0, __v: 0 }`.

- [ ] **Step 1:** Scaffold, add deps `@nestjs/mongoose mongoose @nestjs/config`, dev `tsx`. Remove sample files.
- [ ] **Step 2:** Write `server/CLAUDE.md` (Buster server conventions adapted: Mongoose not TypeORM, module layout from
  spec, commands, env vars).
- [ ] **Step 3:** Verify `npm run build` and `npm run lint` pass; `npm run start` logs Mongo connection. Propose commit.

### Task 3: Seed (generators + attachments split)

**Files:**
- Move (`git mv`): `client/src/mock-server/corpus/{base,extended,queue-feed}.corpus.ts`, `corpus.builder.ts`,
  `client/src/mock-server/capsules.db.ts` (+ its type/const) → `server/src/seed/generators/`
- Create: `server/src/seed/generators/range.util.ts` (copy of client `range`), fix imports to relative
- Create: `server/src/seed/attachments.split.ts`, `server/src/seed/seed.ts`
- Create: schemas `server/src/modules/{corpus,attachments,capsules}/schemas/*.schema.ts`, types in `types/<topic>.types.ts`
- Test: `server/src/seed/attachments.split.spec.ts`
- Modify: `server/package.json` → `"seed": "tsx src/seed/seed.ts"`

**Interfaces:**
- Produces: `buildCorpus(): CorpusDto` and `capsulesSearch(query: string): CapsuleDto[]` (generators, unchanged logic;
  `capsulesSearch('')` = full list used for seeding).
- Produces: `splitAttachments(chats: CorpusChat[]): { chats: StoredChat[]; attachments: AttachmentDoc[] }` and
  `joinAttachments(chats: StoredChat[], attachments: AttachmentDoc[]): CorpusChat[]`.
  `AttachmentDoc = { id: string; chatId: string; msgId?: string; origin: 'message' | 'gallery'; order: number; [field: string]: unknown }`
  (`order` = position in the chat's gallery, to rebuild it in order). Message media → `id: 'att_' + msgId`,
  message gets `attachId`, `attach` removed. Gallery items keep their own `id`; `gallery` removed from the chat.
- Collections (exact names): `apps`, `people`, `chats`, `attachments`, `subjects`, `notifications`, `translators`,
  `zones`, `capsules`, `settings`. `appNone` stored in `apps` with `isNone: true`. `settings` holds one doc
  `{ key: 'corpus', dateRange, today }`. Unique index on `id` for every collection with ids.

- [ ] **Step 1: Write failing tests** in `attachments.split.spec.ts`:
  - `round-trips the real corpus`: `expect(joinAttachments(...Object.values(splitAttachments(corpus.chats)))).toEqual(corpus.chats)` with `corpus = buildCorpus()`.
  - `ids are unique`: `new Set(attachments.map((a) => a.id)).size === attachments.length`.
  - `messages keep no inline media`: no stored message has an `attach` key; every `attachId` resolves to a doc.
  - `covers every media kind`: the set of `kind` in attachments includes `pdf`, `image`, `audio`.
- [ ] **Step 2:** `npx jest attachments.split` → FAIL (not defined).
- [ ] **Step 3:** Implement `splitAttachments`/`joinAttachments` (must restore key order and omit keys that were absent).
- [ ] **Step 4:** `npx jest attachments.split` → PASS.
- [ ] **Step 5:** Implement `seed.ts`: connect, `replaceAll` each collection, ensure indexes, log counts per collection.
  Run `npm run seed`; verify counts > 0 for all 10 collections in `mongosh` (and visible in Compass). Seed is a snapshot:
  the generators shift dates to the seed day, so re-run `npm run seed` to refresh (note in server CLAUDE.md).
- [ ] **Step 6:** Propose commit.

### Task 4: Endpoints

**Files:**
- Create: `server/src/modules/corpus/{corpus.module,corpus.controller,corpus.service,corpus.repository}.ts`
- Create: `server/src/modules/attachments/{attachments.module,attachments.repository}.ts`
- Create: `server/src/modules/capsules/{capsules.module,capsules.controller,capsules.service,capsules.repository}.ts`,
  `capsules/utils/capsules-rank.util.ts`
- Test: `server/test/api.e2e-spec.ts` (Jest + supertest, against the seeded local DB)

**Interfaces:**
- Consumes: `joinAttachments`, schemas, `BaseRepository` (Tasks 2–3).
- Produces: `GET /api/bootstrap` → `CorpusDto` (`apps, appNone, people (Record by id), chats, subjects, notifications,
  translators, zones, dateRange, today`); cached in memory after first build. `GET /api/capsules?q=` →
  `CapsuleDto[]` ranked by `rankCapsules(capsules: CapsuleDto[], query: string): CapsuleDto[]` (same rule as today:
  normalise `_`/whitespace → space, trim, lowercase; prefix or word-prefix matches first, then contains; empty →
  all, in seed order).

- [ ] **Step 1: Write failing e2e tests:**
  - `bootstrap equals the generator`: `GET /api/bootstrap` body `toEqual(JSON.parse(JSON.stringify(buildCorpus())))`.
  - `capsules match the old search`: for `q` in `['', '  ', 'כספ', 'תחבורה_ו', 'KX', 'זהב']` body
    `toEqual(capsulesSearch(q))`.
  - `bootstrap without data`: with an empty `settings` collection (test DB `smalltalk_test`), status `503`,
    body message `'Corpus not seeded — run npm run seed'`.
- [ ] **Step 2:** `npm run test:e2e` → FAIL (404s).
- [ ] **Step 3:** Implement modules, repositories, services, controllers.
- [ ] **Step 4:** `npm run test:e2e` → PASS; `npm run lint` clean.
- [ ] **Step 5:** Propose commit.

### Task 5: Client on the real server

**Files:**
- Create: `client/proxy.conf.json` (`/api` → `http://localhost:3000`)
- Modify: `client/angular.json` (serve `proxyConfig`), `client/src/app/app.config.ts` (drop `mockBackendInterceptor`),
  `client/package.json` (`"name": "smalltalk-client"`), `client/CLAUDE.md`, `client/README.md`
- Delete: `client/src/mock-server/mock-backend.interceptor.ts`, `types/mock-backend.types.ts` (generators already moved)
- Keep: `client/src/mock-server/cx-search.api.ts` (complex search, later step)

- [ ] **Step 1:** Make the changes; update `client/CLAUDE.md` intro ("smalltalk-client", server in `../server`,
  `mock-server/` now only holds the complex-search mock) and Commands (start Mongo + server first).
- [ ] **Step 2:** Verify `npm run build` and `npm run lint` pass in `client/`; `grep -r mock-backend client/src` empty.
- [ ] **Step 3:** Manual: server running + `npm start` → app loads, chats/attachments/gallery look as before, capsule
  search works, Network tab shows `/api/bootstrap` 200 from the proxy. Stop the server, reload → boot error visible.
- [ ] **Step 4:** Propose commit and push to `origin feat-client-v1`.
