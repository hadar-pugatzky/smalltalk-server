# Smalltalk server — design

Date: 2026-12-16

## Intent

Today the Smalltalk client fakes its backend in the browser (`src/mock-server/`, an HTTP interceptor plus an
injected `MockCxApi`). The goal is a real backend: a `smalltalk-server` that owns the data in MongoDB (browsable in
MongoDB Compass on the user's Mac) and serves the endpoints, with the client talking to it over HTTP. Client and server
are two separate private repos under the user's own GitHub account, grouped by a GitHub Project named
"smalltalk"; Michal's repo is no longer used.

## Goals

- Two private repos: `hadar-pugatzky/smalltalk-client` (the former `hadar-pugatzky/smalltalk`, renamed) and
  `hadar-pugatzky/smalltalk-server`, both linked to a GitHub Project "smalltalk" (user's decision, 2026-12-16).
- Local layout: `~/Projects/smalltalk/smalltalk-client/` and `~/Projects/smalltalk/smalltalk-server/`, each its own
  git repo.
- The client keeps its full git history and both branches (`main`, `feat-client-v1`), files at the repo root.
- The client's `origin` points at `smalltalk-client` only; the `michal2315/small` remote is removed.
- MongoDB Community installed locally via Homebrew, running as a service on `mongodb://localhost:27017`, database
  `smalltalk`.
- Server: NestJS 11 + Mongoose, following Buster's server conventions (module per feature, repository + service,
  strict TS, `type` not `interface`, `_` private prefix, no `let`/`for`/`while`, braced `if`s, Prettier settings).
- `npm run seed` in the server loads the current mock data into Mongo (one collection per entity).
- Endpoints `GET /api/bootstrap` and `GET /api/capsules?q=` return exactly the JSON the mock returns today, so the
  client UI behaves identically.
- Client renamed to `smalltalk-client` (package name, README, CLAUDE.md); uses an Angular dev proxy (`/api` →
  `http://localhost:3000`) instead of the mock interceptor.

## Non-goals (this round)

- Moving complex search (the 3-stage `CxApi`) server-side. It stays on the client mock; it needs the query engine
  (`query.engine`, `facets.util`) ported to the server and is a separate step.
- Auth, write endpoints, Docker, deployment to the closed network.
- Changing the data model or the UI.

## Anti-goals

- Any visible change in the client's behaviour or data.
- Losing client git history.
- Any further pushes to Michal's repo.

## Approaches considered

1. Monorepo (`client/` + `server/` in one repo, like Buster). First built, then dropped: the user wants separate repos.
2. **Two separate repos grouped by a GitHub Project (picked).** Each part has its own history and remote; the
   Project groups them and can track issues across both.
3. Fresh monorepo, client copied in without history. Simplest, but throws away the history.

Database: MongoDB (user's choice, via Compass) with Mongoose, instead of Buster's Postgres/TypeORM.

## Data model (Mongo collections)

Seeded from the existing corpus builder output (`buildCorpus()` + capsules list):

| Collection      | Content                                                        |
| --------------- | -------------------------------------------------------------- |
| `apps`          | app sources, including the `none` app (flagged `isNone`)        |
| `people`        | one doc per person (the `people` record, keyed by `id`)         |
| `chats`         | one doc per chat, days/messages embedded; a message's media is `attachId` |
| `attachments`   | every media item (pdf, image, video, audio/recording, doc…): one doc each |
| `subjects`      | subjects                                                        |
| `notifications` | notifications                                                   |
| `translators`   | translators                                                     |
| `zones`         | time zones                                                      |
| `capsules`      | capsules `{ id, name, words }`                                  |
| `settings`      | a single doc with `dateRange` and `today`                       |

**Attachments** (user's request): media lives in its own collection, not inside chats. Each doc:
`{ id, chatId, msgId?, origin: 'message' | 'gallery', sender, time, kind, name, size, state, dur, voice, caption,
pages, ...rest }`. Message attachments get id `att_<msgId>`; gallery items keep their gallery id. In `chats`, a
message's `attach` is replaced by `attachId`, and `gallery` is dropped (rebuilt from `attachments` where
`origin = 'gallery'`). `/api/bootstrap` joins them back so the JSON stays identical. Today's mock media is metadata
only (no file bytes); serving real files (e.g. GridFS + `GET /api/attachments/:id/file`) is a later step.

Documents use the corpus ids as `_id`-independent `id` fields (Mongo's `_id` stays internal and is stripped from
responses). If a chat ever exceeds Mongo's 16 MB document limit, messages move to their own collection — builder's
call after seeding.

## Server layout

```
server/src/
├── main.ts                 # global prefix /api, port from env (default 3000)
├── app.module.ts           # MongooseModule.forRoot(MONGO_URI)
├── modules/
│   ├── attachments/        # attachments schema + repository (read by corpus.service for the join)
│   ├── corpus/             # apps, people, chats, subjects, notifications, translators, zones, settings
│   │   ├── corpus.controller.ts   # GET /api/bootstrap
│   │   ├── corpus.service.ts      # assembles CorpusDto (same shape as today)
│   │   ├── corpus.repository.ts
│   │   ├── schemas/  types/
│   └── capsules/
│       ├── capsules.controller.ts # GET /api/capsules?q=
│       ├── capsules.service.ts    # same ranking as today: prefix/word-prefix first, then contains
│       ├── capsules.repository.ts
│       ├── schemas/  types/
├── seed/                   # seed.ts + the corpus generator files moved from client/src/mock-server
└── shared/                 # base repository, consts
```

Env: `.env` with `MONGO_URI=mongodb://localhost:27017/smalltalk` and `PORT=3000`; `.env.example` committed.

## Client changes

- Remove `mockBackendInterceptor` from `app.config.ts`; add `proxy.conf.json` and wire it into `ng serve`.
- Delete the mock files that moved to the server (interceptor, capsules db, corpus generators). Keep
  `cx-search.api.ts` (complex search) until that step.
- Rename package to `smalltalk-client`; update CLAUDE.md (mock-server section, commands, running the server).

## Repos

Each repo's `CLAUDE.md` says what Smalltalk is, names the other repo (sibling folder), and how to run both. This
design and its plan live in the server repo under `docs/superpowers/`.

## Left to the builder

- Exact Mongoose schema typing per entity (loose `Mixed` sub-docs are fine where the client types use `any`).
- Whether the corpus generator files are copied verbatim into `server/src/seed/` (preferred, with `// @ts-nocheck`
  like the client's legacy layer) or the seed imports a JSON dump.
- Response caching for `/api/bootstrap` (the payload is static).
