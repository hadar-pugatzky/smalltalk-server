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
`/attachment-actions`, `/s3`, `/nickname`, `/pinned-app`, `/pinned-contact`, `/preferences`, `/whats-new`,
`/complex-search`, `/queues`, `/alert`, `/alert-rule`. Deliberate differences: `GET /s3/attachment` needs a token; API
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
| POST   | `/api/v1/complex-search/big-search` | `{ data: { to, from?, confirmedMessageCount }[], totalCount }`: the chatrooms of one app with matches (`to` / `from` are `original_id`s) |
| POST   | `/api/v1/complex-search/small-search`, `/tiny-search` | Details of big-search rows: the chatroom and its newest match |
| POST / GET | `/api/v1/complex-search/big-search-async`, `/:searchId/stream`, `/:searchId/stop` | The same search in the background: 202 with its id, its event stream, stop |
| GET    | `/api/v1/auth/me` | `{ email, username, userType }` |
| GET    | `/api/v1/queues?userMail=&searchValue=&application=&skip=&limit=` | Saved searches on permitted apps, newest first, with the whole `application` |
| POST   | `/api/v1/queues/save`, `/duplicate` | Create; copy one (named `… - duplicated by <username>`, the user its only admin) |
| PATCH / DELETE | `/api/v1/queues/:id` | Admins only (403). PATCH reads the id from the body; both return the document as it was; DELETE is soft |
| GET    | `/api/v1/alert?skip=&limit=`, `/notReadenCount` | The user's alert notifications, newest first; unread count |
| GET    | `/api/v1/alert-rule?skip=&limit=`, `/nameExists/:name` | Alert rules, newest first; is a name taken |
| POST / PUT / DELETE | `/api/v1/alert-rule/create`, `/edit`, `/:name` | `edit`: creator and editors (returns the rule as it was); delete: creator only (401) |
| POST   | `/api/v1/alert/markReaden` | Body `{ alertId, isReaden? }` (`false` = unread again, not in the reference); the notification as it was, or `null` |
| POST / PATCH / DELETE | `/api/v1/alert`, `/:id` | The old saved-search alerts (`alerts` collection); no screen uses them |
| GET    | `/api/v1/user?applicationId=&search=&skip=&limit=` | Users of one application, pinned first, with `nickname` and `isPinned` |
| GET    | `/api/v1/user/:id` | One user or `null` |
| POST   | `/api/v1/user/ids` | Body `{ ids }` → users with `nickname`; ids out of scope are left out |
| GET    | `/api/v1/chatroom?userIds=&search=&fromDatetime=&toDatetime=&sortBy=&sortDirection=&skip=&limit=` | Chatrooms; `userIds` is a JSON array (any of them), dates keep rooms with a message in the window |
| GET    | `/api/v1/chatroom/search?chatRoomId=&phrase=` | `{ count, data: Message[] }` |
| GET    | `/api/v1/chatroom/combined-search`, `/combined-search/byUser` | Rooms, users and messages matching a text; one user's messages |
| GET    | `/api/v1/chatroom/:id` | One chatroom or `null` |
| GET    | `/api/v1/attachment/:id/all-media`, `/media`, `/documents`, `/media-count` | A chatroom's files, newest first (`limit` 0 = all) |
| GET / POST | `/api/v1/message`, `/message/*` | Messages, neighbors, last message, read receipts, translation (see the reference) |

**Complex search** (`src/modules/complex-search/`): one application per request, a tree of words, contacts and chatrooms
(`utils/complex-filter.util.ts` turns it into a Mongo filter). Where the reference is silent: words match `content` without
case, per message; `optional` words count only when there is no `must` word, and then one has to match; `oneWay: true` means
messages the contacts sent, `false` all messages of the chatrooms they are in. There are no file, date or language
conditions. Background searches live in memory (5 minutes after they finish), and only their starter can read or stop them.
Find in a chat is `/chatroom/search`, inside a contact's chats `/chatroom/combined-search`.

**Capsules** (`src/modules/capsule/`) are read straight from the local `vectavor` DB (`VECTAVOR_CONNECTION`,
collection `capsules`, documents shaped like `CapsuleWithTerms` without `termsAmount`; read-only). No Vectavor HTTP
service or mock: the server only has to serve the client what it needs. Don't drop the DB; the old capsule generator is
in git history (`534b6a1`).

**Queues** (`src/modules/queues/`) are the saved searches: name, `ComplexCondition`, one application, `admins`. **Alerts**
(`src/modules/alert/`) are notifications, collection `alert_notifications`: messages that matched an alert rule. The alert
service writes them (it reads new messages from Rabbit and checks the rules); this server only adds to `readBy`. Locally it
does not run, so they are mock ones. **Alert rules** are in `src/modules/alert-rule/`, collection `alert_rules` (mock too).
Beyond the reference: `is_active` (the alert service must skip rules that are off; `edit` takes an optional `isActive`), `edit`
also updates `query`, and editors may use it. Not built, because no screen uses them: `/alert/markAllReaden`,
`/alert-rule/changeIsSendMail`, `searchValue`. Names are unique because the API deletes by name. Queues live in our `smalltalk`
DB too, collection `queues`. `saved_searches`, `queue_seen` and
`queues_before_convert` are the data from before the conversion of 2026-12-19 and nothing reads them.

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
- smalltalk (`TAVOR_CONNECTION`): `MessageRead`, `Pin`, `Nickname`, `Preferences`, `VersionSeen`, `Queue`, `Alert`, `AlertNotification` and `AlertRule`, each registered in its own module.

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
