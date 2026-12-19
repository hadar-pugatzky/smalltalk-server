# CLAUDE.md — Smalltalk server

NestJS 11 API for Smalltalk (`smalltalk-server`). The client is the sibling repo `../smalltalk-client`
(GitHub `hadar-pugatzky/smalltalk-client`); both are grouped in the GitHub Project "smalltalk". Serves the data the client loads, from two local MongoDB databases that mirror production.
Conventions follow the team standard (Buster repo, `dev` branch, `app/server/CLAUDE.md`), with MongoDB/Mongoose in
place of Postgres/TypeORM.

## Tech Stack
- NestJS 11 / Node.js / TypeScript (strict)
- MongoDB (local, Homebrew `mongodb-community`) via **Mongoose** (`@nestjs/mongoose`)
- No spec/unit test files: verify with type-check, lint, build and requests against the running server

## Commands
```bash
npm run start        # Watch mode (same as start:dev), http://localhost:3000/api/v1
npm run build        # Compile to dist/
npm run lint         # ESLint with auto-fix
```

Env (`.env`, gitignored), **required, no defaults in code** (the server stops if one is
missing): `MONGO_URI` (our own DB, locally `mongodb://localhost:27017/smalltalk`), `WATSON_MONGO_URI` (locally
`mongodb://localhost:27017/watson`), `PORT`, `VECTAVOR_MONGO_URI` (capsules, locally
`mongodb://localhost:27017/vectavor`). The `api/v1` prefix is set in `main.ts`. Optional, local only:
`DEV_ALLOWED_APPS` (`all` by default, or comma-separated application ids), `DEV_USER_EMAIL`.
`.env` is read at startup: restart the server after changing it.

## Production architecture (what this server mirrors)
- **Watson** (an external collector) keeps ingesting chats from the apps into its MongoDB: `messages`, `chatrooms`,
  `attachments`, `users`, `applications`. This server **only reads** it (services only ever `find` on watson models).
  The `messages`, `chatrooms` and `attachments` schemas are the real shapes; `users` (one application each) and `applications` (`title`,
  `operations`) are inferred from the API reference.
- **smalltalk** (connection `TAVOR_CONNECTION`) is our own DB: read receipts (`messagereads`, `{ messageId, appUserEmail,
  displayName, readDatetime }`), `pins`, `nicknames`, `preferences`, `versions_seen`, and the collections below that wait for `smalltalk-alerts`.
- **Other services own the rest** (not our DBs, not this server): `smalltalk-alerts` (notifications, saved searches,
  queues, alerts), a translation service (translators), `vectavor` (capsules). Time zones are a client constant, "today"
  is the real date, the default date range is a client default.
- **UI flow:** app → user → chatroom → messages. Users come from Watson (`chatrooms.all_users` → `users`; a sender
  missing from `users` falls back to `from.display_name`). There is no "subject" in the data.
- **Auth:** the gateway verifies the JWT and the API key; `AuthGuard` (global, `src/shared/auth/`) only decodes the
  token into a `FullVerifiedToken` (`username`, `fullName`, `email`, `groups`, `firstName`, `lastName`, `displayName`,
  `uniqueId`, `allowedApps`; claim names in `auth.consts.ts`), and handlers take it with
  `@GetFullVerifiedTokenWithApiKey() token: FullVerifiedToken`. The token comes in the `token` (or `rsa-token`) header; an invalid one is
  a 401, one without `allowedApps` a 422. Outside production a request without a token gets the dev user's token.
- **Access rule:** a user never sees a chatroom (or its messages/attachments) whose `application` is not in
  `allowedApps`. Every read-only query starts from `allowedAppsFilter(user)`; attachments have no `application`, so
  they are reached through allowed chatrooms. A room the user may not see is `null` or `[]`, never a 403.
- Watson writes all the time: **nothing is cached**.

## Endpoints (global prefix `/api/v1`)
**The contract is `docs/inner-api-reference.md`** (the inner server's printed reference, transcribed): paths, parameters
and field names are copied exactly, typos included (`edited_datatime`). The server returns documents as stored (plus `id`);
the client builds its display shapes. Out-of-scope or missing data is `[]` / `null` / `{}` with 200, not 404. Lists take
`skip` (0) and `limit` (100). Built so far: `/application`, `/chatroom`, `/user`, `/message`, `/attachment`,
`/attachment-actions`, `/s3`, `/nickname`, `/pinned-app`, `/pinned-contact`, `/preferences`, `/whats-new`.
Still the client's own shapes, to be replaced: `/search` (by `/complex-search`), `/saved-search` + `/queue` (by `/queues`),
`/alert` (by `/alert-rule` + `/alert`). Deliberate differences: `GET /s3/attachment` needs a token; API
keys, `/permissions` and impersonation are not built; translation returns the text unchanged.

| Method | Path                  | Returns                                                                  |
| ------ | --------------------- | ------------------------------------------------------------------------ |
| GET    | `/api/v1/application?search=&skip=&limit=` | The user's permitted applications, by title, with `isPinned` (`search` = title contains) |
| GET    | `/api/v1/application/all?search=&skip=&limit=` | Every application, not scoped to the user        |
| GET    | `/api/v1/application/search?applicationId=&phrase=&skip=&limit=` | Watson `Message[]` of one app whose content contains `phrase` (case-insensitive), newest first; `[]` when not permitted |
| GET    | `/api/v1/application/search/count?applicationId=&phrase=` | `{ count }` of the above; `null` when not permitted |
| GET    | `/api/v1/application/:id` | One application; `{}` when not permitted, `null` when missing |
| GET    | `/api/v1/capsule?searchQuery=&skip=&limit=` | `BaseCapsule[]` (no terms, `termsAmount`; name-prefix matches first)|
| GET    | `/api/v1/capsule/:id` | `CapsuleWithTerms`; 404 when not found|
| POST   | `/api/v1/capsule/bulk` | Body `{ ids }` → `{ capsules: CapsuleWithTerms[], missing: string[] }` |
| POST   | `/api/v1/search` | Body `SearchRequest` (`type`, `text` or `tree`, `appIds`, `contactId`, `chatId`, `chatIds`, `senderIds`, `dateRange`, `skip`, `limit`) → `{ items: { id, chatId, sentAt, day: { date, iso }, message }[], total, chats: Record<id, ChatSummary>, people }`, newest first; hits in rooms the user can't see are dropped |
| GET    | `/api/v1/auth/me` | `{ email, username, userType }` |
| GET    | `/api/v1/saved-search` | The user's saved searches (newest first) then the team's shared ones; each has `id` and `mine` |
| POST / PATCH / DELETE | `/api/v1/saved-search`, `/:id` | Create; change or delete one of the user's own (someone else's id is 404). Deleting also deletes the user's alerts and queues on it |
| GET / POST / PATCH / DELETE | `/api/v1/alert`, `/:id` | The user's alerts; owner only |
| GET / POST / PATCH / DELETE | `/api/v1/queue`, `/:id` | The user's queues plus the team's shared ones; only the owner changes one |
| GET    | `/api/v1/queue/seen` | Seen marks by queue item id, `{ by, at }`; the user's own have `by: 'me'` |
| POST   | `/api/v1/queue/seen` | Body `{ itemIds, at }`: marks items seen for the whole team (the first mark stays) |
| DELETE | `/api/v1/queue/seen/:itemId` | Puts an item back in the queue |
| GET    | `/api/v1/user?applicationId=&search=&skip=&limit=` | Users of one application, pinned first, with `nickname` and `isPinned` |
| GET    | `/api/v1/user/:id` | One user or `null` |
| POST   | `/api/v1/user/ids` | Body `{ ids }` → users with `nickname`; ids out of scope are left out |
| GET    | `/api/v1/chatroom?userIds=&search=&fromDatetime=&toDatetime=&sortBy=&sortDirection=&skip=&limit=` | Chatrooms; `userIds` is a JSON array (any of them), dates keep rooms with a message in the window |
| GET    | `/api/v1/chatroom/search?chatRoomId=&phrase=` | `{ count, data: Message[] }` |
| GET    | `/api/v1/chatroom/combined-search`, `/combined-search/byUser` | Rooms, users and messages matching a text; one user's messages |
| GET    | `/api/v1/chatroom/:id` | One chatroom or `null` |
| GET    | `/api/v1/attachment/:id/all-media`, `/media`, `/documents`, `/media-count` | A chatroom's files, newest first (`limit` 0 = all) |
| GET / POST | `/api/v1/message`, `/message/*` | Messages, neighbors, last message, read receipts, translation (see the reference) |

**Search** (`src/modules/search/`) serves the client's four searches (`complexSearch`, `generalSearch`, `combinedSearchQuery` needs `contactId`, `chatSearch` needs `chatId`). Every search starts from the allowed apps (narrowed, never widened, by `appIds`) and the `dateRange` (local days in UTC+3, both ends included). A query tree is translated to a Mongo filter with the client's semantics (`utils/search-filter.util.ts`): `content` (regex on `content`; capsules expanded from `vectavor`), `sender`, `chat`, `attachment` (`kindIs` via `attachments.file_extension`), `date`; `language` is not in the data and matches all.

**Capsules** (`src/modules/capsule/`) are read straight from the local `vectavor` DB (`VECTAVOR_CONNECTION`,
collection `capsules`, documents shaped like `CapsuleWithTerms` without `termsAmount`; read-only). No Vectavor HTTP
service or mock: the server only has to serve the client what it needs. Don't drop the DB; the old capsule generator is
in git history (`534b6a1`).

**Saved searches, alerts and queues** (`src/modules/saved-search/`, `alert/`, `queue/`) belong to `smalltalk-alerts`,
which does not exist yet; until it does they live in our `smalltalk` DB (`TAVOR_CONNECTION`), collections
`saved_searches`, `alerts`, `queues`, `queue_seen`. Documents keep the client's shapes plus `ownerEmail` (from the JWT);
`shared: true` marks the team's searches and queues every user sees. Responses swap `_id`/`ownerEmail` for `id`/`mine`,
and request bodies are whitelisted and type-checked (`src/shared/utils/owned-document.util.ts`). The local data was
loaded once from the client's old seed; there is still no seed script.

**No startup payload.** The client loads each resource when a view needs it (apps, chat rooms, paged messages, neighbors,
files, search). Don't add an endpoint that returns everything at once.

## Data (no seed)
There is no seed script and no mock data in the code. The local `watson` and `smalltalk` databases are the only copy of
the mock data (Watson's real shapes, real ObjectIds, real `Date`s); don't drop them. If they are lost, the old
generators and seed are in git history (`src/seed/`).

## Architecture
Each feature lives in `src/modules/<feature>/`: `<feature>.module.ts`, `<feature>.controller.ts`,
`<feature>.service.ts` (logic), `types/<topic>.types.ts`, `consts/`, `utils/` (pure functions).

`app.module.ts` opens the two connections (`WATSON_CONNECTION`, `TAVOR_CONNECTION`). Each feature module registers
the models it uses with `MongooseModule.forFeature([...], <connection>)`, and its services inject the model itself (no
repository layer):
- watson: schema classes in `src/shared/schemas/` (`@Schema`/`@Prop`, every `@Prop` with an explicit `type`); inject with `@InjectModel(Message.name, WATSON_CONNECTION)` and
  query with `.find(...).lean<Message[]>().exec()`. Never write it.
- vectavor: `Capsule` (schema in `src/shared/schemas/`, registered in `CapsuleModule`), read-only.
- smalltalk (`TAVOR_CONNECTION`): `MessageRead`, `Pin`, `Nickname`, `Preferences`, `VersionSeen` and the saved search / alert / queue schemas, each registered in its own module.

## Conventions
- **Strict TypeScript**: no `any`, explicit types
- **Explicit access modifiers** on every class member; private members `_` prefix
- **Booleans**: `is` prefix; **Constants**: UPPER_SNAKE_CASE in `consts/` folders
- **`type`, never `interface`**
- **No `for`/`while`/`let`**: use `map`, `filter`, `forEach`, `reduce`
- **Always brace `if` statements**
- **Full-word names**, lambda parameters included
- **DTOs**: request query and body are classes in the module's `dto/` (`name.dto.ts`, class-validator decorators,
  `@Type(() => Number)` for query numbers; the global `ValidationPipe` in `main.ts` validates, converts and drops
  undeclared fields). Create and Update bodies are separate classes (Update: every field optional; pass it through
  `definedFields` before writing, unsent fields are `undefined` on the instance). The handler takes its inputs
  (`@Param`, `@Query() query: XDto`, `@Body() body: XDto`) then `@GetFullVerifiedTokenWithApiKey() token`, and calls
  the service with the values first and `token` last.
- **Response DTOs** live in their own feature too: `src/modules/<feature>/dto/<feature>.dto.ts` (`type`s, e.g. `MessageDto` and
  `FullMessageDto` in `message.dto.ts`). Never one shared file for all features.
- **File names**: lowercase kebab-case, `name.kind.ts`

## Prettier
`semi: true`, `singleQuote: true`, `trailingComma: "all"`, `printWidth: 120`, `tabWidth: 2`, `arrowParens: "always"`
