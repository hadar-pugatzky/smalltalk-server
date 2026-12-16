# CLAUDE.md — Smalltalk server

NestJS 11 API for Smalltalk (`smalltalk-server`). The client is the sibling repo `../smalltalk-client`
(GitHub `hadar-pugatzky/smalltalk-client`); both are grouped in the GitHub Project "smalltalk". Serves the data the client loads, from a local MongoDB.
Conventions follow the team standard (Buster repo, `dev` branch, `app/server/CLAUDE.md`), with MongoDB/Mongoose in
place of Postgres/TypeORM.

## Tech Stack
- NestJS 11 / Node.js / TypeScript (strict)
- MongoDB (local, Homebrew `mongodb-community`) via **Mongoose** (`@nestjs/mongoose`)
- Jest (unit tests only)

## Commands
```bash
npm run start:dev    # Watch mode, http://localhost:3000/api
npm run build        # Compile to dist/
npm run lint         # ESLint with auto-fix
npm run seed         # (Re)load the mock data into MongoDB — drops and refills every collection
npm run test         # Unit tests (src/**/*.spec.ts) — no e2e tests
```

Env (`.env`, see `.env.example`): `MONGO_URI` (default `mongodb://localhost:27017/smalltalk`), `PORT` (default 3000).

## Endpoints (global prefix `/api`)
| Method | Path              | Returns                                                                  |
| ------ | ----------------- | ------------------------------------------------------------------------ |
| GET    | `/api/bootstrap`  | The whole corpus (`CorpusDto`), 503 if the DB is not seeded. Cached in memory: restart the server after a re-seed |
| GET    | `/api/capsules?q=`| Capsules whose name matches `q` (prefix/word-prefix first, then contains) |

## Collections
`apps` (incl. the `none` app, `isNone: true`), `people`, `chats`, `attachments`, `subjects`, `notifications`,
`translators`, `zones`, `capsules`, `settings` (one doc, `key: 'corpus'`, with `dateRange` and `today`).

Every document carries `order` (its seed position); `BaseRepository.findAll` sorts by it and strips `_id`, `__v`,
`order` from responses.

**Attachments:** every media item (pdf, image, video, audio/recording, doc…) is its own document
`{ id, chatId, msgId?, isInGallery, sender?, time?, ...media fields }`. In `chats`, a message's media is an
`attachId` and the chat has no `gallery`; `joinAttachments` (`src/modules/attachments/utils/attachments-split.util.ts`)
puts them back for `/api/bootstrap`. A file sent in a message and shown in the gallery is ONE document
(`isInGallery: true`); media that is only in a message gets `id: att_<msgId>`, `isInGallery: false`. Media is metadata only for now (no file bytes).

## Seed
`src/seed/generators/` holds the mock data generators moved verbatim from the client (`// @ts-nocheck`, excluded from
lint). They shift every date so the newest messages land on the day the seed runs — the stored data is a snapshot of
that day; re-run `npm run seed` to refresh.

## Architecture
Each feature lives in `src/modules/<feature>/`: `<feature>.module.ts`, `<feature>.controller.ts`,
`<feature>.service.ts` (logic), `types/<topic>.types.ts`, `consts/`, `utils/` (pure functions, unit-tested).

Collections are pass-through (`strict: false`): schemas live in `src/shared/schemas/collections.schema.ts`, one
repository per collection is built by `collectionRepositoryProvider(COLLECTIONS.x)`
(`shared/repositories/collection.repository.ts`, extends `BaseRepository`) and injected with
`@Inject(repositoryToken(COLLECTIONS.x))`.

## Conventions
- **Strict TypeScript**: no `any` (generators excepted), explicit types
- **Explicit access modifiers** on every class member; private members `_` prefix
- **Booleans**: `is` prefix; **Constants**: UPPER_SNAKE_CASE in `consts/` folders
- **`type`, never `interface`**
- **No `for`/`while`/`let`**: use `map`, `filter`, `forEach`, `reduce`
- **Always brace `if` statements**
- **Full-word names**, lambda parameters included
- **File names**: lowercase kebab-case, `name.kind.ts`

## Prettier
`semi: true`, `singleQuote: true`, `trailingComma: "all"`, `printWidth: 120`, `tabWidth: 2`, `arrowParens: "always"`
