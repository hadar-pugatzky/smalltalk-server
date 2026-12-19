# Inner server: API Endpoint Reference (transcribed from photos)

Pages transcribed: all 27. Field names are verbatim, typos included. `?` = optional.
"Group" = the permission group an API key must include (ignored for session tokens).

## Basics (p. 1-2)
- Base URL `http://localhost:3000/api/v1`. The response body is the object or array itself, not wrapped in `{ data }`.
  Every message has `id` as an alias of `_id`. Dates are ISO strings.
- List endpoints take `skip` (default 0) and `limit` (default 100), numbers in the query string.
- Reads = GET, mutations = usually POST. Exceptions: `DELETE /queues/:id`, `PATCH /queues/:id`, `PUT /alert-rule/edit`,
  `DELETE /alert-rule/:name`, and GETs that mutate (`alert/markAllReaden`, `alert-rule/changeIsSendMail`).
- Docs UI `/api/v1/docs`, OpenAPI `/api/v1/docs-json`.
- Suggested first calls: `GET /application`; `GET /chatroom?limit=10&sortBy=latestMessageDateTime&sortDirection=desc`;
  `GET /message?chatRoomId=<id>&limit=20`. `[]` from the first means the scope (`allowedApps`) is empty.

## Authentication (p. 1-2), one of
- Session token: header `token:` or `rsa-token:`. Scope derived from the holder's permissions.
- API key: `x-api-key: rbk_...`. Carries `groups`, `allowedApps` and its own rate limit (`X-RateLimit-*` response headers).
- API key acting as a user: `x-api-key` + `x-username: <username>`. The user's identity and scope replace the key's.
  Required for endpoints marked [needs user identity].

Reads return only messages of allowed applications. Out-of-scope data usually returns `[]` / `null` / `{}`, not 403.
Errors: 401 no/invalid credentials, or key lacks the group; 400 invalid/missing parameters; 422 authenticated but scope
cannot be resolved (e.g. a token without `allowedApps`).

Groups: `<feature>-get-basic-data` | `<feature>-get-full-data` | `<feature>-update/delete-data`. Features: queue, nickname,
complex-search, user, attachment, rabbit, kartoffel, alert, alert-rule, application, chatroom, message, summaries (basic
only). Literal group `admin` guards API-key management and impersonation; permissions endpoints use `permissions-*` groups
and also require the admin user type.

## Shapes (p. 2-6)
**Application**: `id` string (also `_id`), `title` string, `operations` string[], `isPinned` boolean (only on `GET /application`).

**Chatroom**: `id`, `display_name`, `is_group` boolean, `original_id`, `latest_message_datetime` date, `application` id,
`all_users` string[] ids.

**Message**: `id`; `from { display_name, original_id, user_id }`; `to { chat_room_id, original_id, display_name, is_group }`;
`content`; `is_deleted`, `is_edited` boolean; `sent_datetime` date; `edited_datatime` (sic), `delete_datetime` date | null
("name typo is load-bearing"); `parent_message` Message | null; `attachment_filename` string | null;
`attachment_size` number (bytes) | null; `attachment_preview`, `attachment_metadata` object (neither is in the example JSON);
`attachment_exists`, `has_attachment`, `has_attachments` boolean; `attachments` File[] (Attachment objects);
`application` id; `s3_xml_path` string | null.

**User**: `_id` / `id`, `display_name`, `username` (handle), `original_id`, `application` id, `nickname` string (list
endpoints only), `isPinned` boolean (list endpoint only). The example JSON shows `_id`, not `id`.

**Attachment**: `attachment_id`, `msg_id`, `chatroom_id`, `creation_time`, `updated_datetime` date, `file_extension`,
`filename`, `md5`, `metadata` object (e.g. `{ width, height }`), `watson_result_filepath`, `size` number (bytes),
`source_phone_number` string | null, `download_method` string (e.g. `direct`), `s3_xml_path` null,
`msg` Message (list endpoints only, may be absent; example `{ id, sent_datetime, content }`),
`tziuah_status` `'download' | 'request' | 'disable' | 'none'`.

## Applications (p. 6-8)
- `GET /application?search?&skip?&limit?`, group application-get-basic-data. `search` = case-insensitive match on `title`.
  Returns Application[] including `isPinned`.
- `GET /application/:id`, application-get-basic-data. Application; `{}` if outside scope, `null` if missing.
- `GET /application/search?applicationId&phrase&fromDatetime?&toDatetime?&skip?&limit?`, application-get-full-data.
  Message[]; `[]` if the application is not permitted.
- `GET /application/search/count?applicationId&phrase&fromDatetime?&toDatetime?`, application-get-basic-data.
  `{ "count": 17 }`; `null` if not permitted.
- `GET /application/all?search?&skip?&limit?`, application-get-full-data. Application[], not limited to the scope.

## Chatrooms (p. 8-10)
- `GET /chatroom?userIds?&search?&fromDatetime?&toDatetime?&skip?&limit?&sortBy?&sortDirection?`, chatroom-get-full-data.
  `userIds` = JSON-array string `["id1","id2"]`; `search` = name match; dates = activity window;
  `sortBy` `'latestMessageDateTime' | 'displayName'`; `sortDirection` `'asc' | 'desc'`. Returns Chatroom[].
- `GET /chatroom/:id`, chatroom-get-basic-data. Chatroom or `null`.
- `GET /chatroom/combined-search` (parameters as `GET /chatroom`), chatroom-get-basic-data. Returns
  `{ count: { chatrooms, users, messages }, data: [{ type, data }] }`; type `'chatroom'` = Chatroom, `'user'` = User,
  `'message'` / `'sender_message'` = Message.
- `GET /chatroom/combined-search/byUser?userId&userIds?&skip?&limit?&fromDatetime?&toDatetime?`, chatroom-get-basic-data.
  `userIds` = JSON-array string. Returns `{ count: { messages: 5 }, data: Message[] }`.
- `GET /chatroom/search?chatRoomId&phrase&fromDatetime?&toDatetime?`, chatroom-get-full-data.
  Returns `{ count: 3, data: Message[] }` (here `count` is a number).

## Messages (p. 10-13)
- `GET /message?chatRoomId&fromDatetime?&toDatetime?&skip?&limit?`, message-get-basic-data. Message[], newest first.
- `GET /message/first-messages?chatRoomId&fromDatetime&toDatetime&limit?`, message-get-basic-data. Both dates required.
  The earliest messages in the window, Message[].
- `GET /message/last-message?chatRoomId`, message-get-basic-data. Message or `null` (some file fields omitted).
- `GET /message/neighbors?messageId&chatroomId&applicationId&direction?&fromDatetime?&toDatetime?&limit?`,
  message-get-basic-data. Here it is `chatroomId` (lowercase r), unlike `chatRoomId` elsewhere. `direction`
  `'before'` (default) | `'after'`; `limit` default 100. Message[], ascending by time.
- `GET /message/has-more?chatRoomId&fromDatetime?&toDatetime?`, message-get-basic-data. Counts of the messages outside the
  window on each side: `{ "before": 12, "after": 0 }`.
- `GET /message/full/:id`, message-get-basic-data. One Message, fully expanded (application, files, chatroom).
- `POST /message/full/batch`, message-get-basic-data. Body `{ messagesIds: string[] }` (sic, required). Expanded Message[].
- `POST /message/update-reads`, no group, [needs user identity]. Body `{ messageIds: string[] }` (required, non-empty).
  Returns `{ "success": true, "insertedCount": 2, "upsertedCount": 1 }`.
- `GET /message/get-reads/:messageIds`, no group. Path = comma-separated message ids. Returns an object by message id,
  unknown ids map to `[]`: `{ "<id>": [{ appUserEmail, displayName, readDatetime }], "<id>": [] }`.

Text conversion:
- `GET /message/translate?data&data&lang`, message-get-basic-data. `data` string[] (repeated parameter), `lang` string
  (required by validation, currently unused). Returns string[], same order.
- `GET /message/translate/text?data`, message-get-basic-data. `data` string. Returns a string.
- `POST /message/translate/new`, message-update/delete-data. Body `{ data: string[], lang: string }`. Returns string[].
- `POST /message/translate/1234`, message-update/delete-data. Same body. Returns string[] (1234 translator).

## Complex search (p. 13-15)
All 6 endpoints: group complex-search-get-basic-data. Three tiers: **big** (find chatrooms matching query + date range),
**small** (expand selected results), **tiny** (single-chatroom detail).

Typical flow: `POST /complex-search/big-search-async` returns `{ searchId, status: 'queued' }`; open its `GET .../stream` to
receive rows as they are found (or `POST .../stop` to cancel); then `POST small-search` with the selected rows, and
`tiny-search` to expand a single chatroom. `POST big-search` does the first step synchronously without the queue.

```ts
ComplexCondition = { oneWay: boolean, recursiveQuery: ContactRecursiveQuery }
ContactRecursiveQuery = { logic: 'and' | 'or', query: (ContactRecursiveQuery | ContactCondition)[] }
ContactCondition = { contactIds: ContactChip[], chatRoomIds: ContactChip[], condition: TermRecursiveQuery }
TermRecursiveQuery = { logic: 'and' | 'or', query: (TermRecursiveQuery | Condition)[] }
Condition = { words: IWord[] }
IWord = { value: string, operator: 'must' | 'mustNot' | 'optional' }
ContactChip = { id: string, value: string, operator: 'mustNot' | 'optional' }
```

Common body (all search endpoints): `query` ComplexCondition, required; `dateRange` `[from, to]` ISO dates, required;
`application` application id, required; `searchValue` string, optional free-text filter.

```json
{
  "query": {
    "oneWay": false,
    "recursiveQuery": {
      "logic": "and",
      "query": [
        {
          "contactIds": [{ "id": "6789abcdef01234567890003", "value": "Yosi", "operator": "optional" }],
          "chatRoomIds": [{ "id": "6789abcdef01234567890002", "value": "Project Alpha", "operator": "optional" }],
          "condition": { "logic": "and", "query": [{ "words": [{ "value": "example", "operator": "must" }] }] }
        }
      ]
    }
  },
  "dateRange": ["2026-12-01T00:00:00.000Z", "2026-12-14T00:00:00.000Z"],
  "application": "6789abcdef01234567890001",
  "searchValue": "example"
}
```

- `POST /complex-search/big-search-async`: 202 `{ searchId: string, status: 'queued' }`, or an event stream inline (header
  `X-Search-Id`).
- `GET /complex-search/big-search-async/:searchId/stream`: event stream, progress + result rows until done. (The event
  names and format are not documented.)
- `POST /complex-search/big-search-async/:searchId/stop`: empty (200).
- `POST /complex-search/big-search`: `{ data: { to, from?, confirmedMessageCount }[], totalCount }`, one row per matching
  chatroom. Example: `{ "data": [{ "to": "100200300", "from": "12345678", "confirmedMessageCount": 12 }], "totalCount": 1 }`.
  `to` / `from` look like the chatroom's / user's `original_id`, not `_id` (same values as in the shape examples).
- `POST /complex-search/small-search`: body adds `results: { to, from? }[]` (rows picked from big search). Returns
  `{ to: Chatroom, lastConfirmedMessage: Message, from?: User }[]`.
- `POST /complex-search/tiny-search`: body adds `chatroom: { to, from? }` (one row). Returns the same as small-search;
  `[]` if the application is not in scope.

## Attachments: /attachment, /s3, /attachment-actions (p. 15-17)
`:id` = chatroom id. First four: group attachment-get-basic-data.
- `GET /attachment/:id/media-count`: the count as a **string**, e.g. `"42"`.
- `GET /attachment/:id/all-media?skip&limit` (numbers, 0 = unlimited): Attachment[] including `msg` and `tziuah_status`,
  newest first.
- `GET /attachment/:id/media` (same parameters): media types only (png, jpeg, jpg, mp3, mp4).
- `GET /attachment/:id/documents` (same parameters): the other file types.
- `GET /s3/attachment?s3_param=<attachmentId>`: **public route, no auth**. The file binary with its content type; 404 if
  unavailable.
- `POST /attachment-actions`, rabbit-update/delete-data, [needs user identity]. Body `{ attachmentId: string }`. Returns a
  status string (`'not_found' | 'download' | 'disable' | 'missing_id_error'`) or a retrieval receipt (shape not documented).
- `GET /attachment-actions/:id/request-all-by-chatroom`, rabbit-get-full-data, [needs user identity]. Returns
  `{ total, results: { attachmentId, status, error? }[] }`, e.g. status `"sent"`, or `"failed"` with
  `"error": "retrieval unavailable"`.

## Queues = saved searches: /queues (p. 17-18)
**Queue**: `_id`, `query` ComplexCondition, `name`, `application` id, `admins` string[] (emails), `deletedAt` date | null,
`createdAt`, `updatedAt`.
- `POST /queues/save`, queue-update/delete-data. Body `{ query, name, application, admins }`, all required. The created Queue.
- `GET /queues?userMail?&searchValue?&application?&skip?&limit?`, queue-get-full-data. `searchValue` = name match,
  `application` = application id. Queue[] with `application` expanded to the full Application object or `null`.
- `PATCH /queues/:id`, queue-update/delete-data. Body `{ id: string, queueChanges: Queue }`, e.g.
  `{ "id": "...", "queueChanges": { "name": "Renamed saved search" } }`. The id is taken from the body, the path `:id` is
  ignored. Returns the **pre-update** Queue.
- `DELETE /queues/:id`, queue-update/delete-data. Soft delete (sets `deletedAt`). The pre-update Queue; 404 if missing.
- `POST /queues/duplicate`, queue-update/delete-data, [needs user identity]. Body `{ queueId: string }`. The new Queue, named
  `"name - duplicated by user"`.

## Watch rules: /alert-rule (p. 18-19)
**Rule**: `_id`, `name`, `application_id`, `query` ComplexCondition, `created_by` email, `user_mails` string[],
`is_send_mail` boolean, `is_send_ijump` boolean, `editor_user_mails` string[], `createdAt`, `updatedAt`.
Change endpoints are creator-only (401 otherwise); always authenticate with user identity.
- `GET /alert-rule?searchValue?&limit&skip?`, alert-rule-get-basic-data, [needs user identity]. `limit` is **required**;
  `searchValue` = name match. Rule[] plus `users: string[]` (recipients minus me) and `creatorFullName?: string`.
- `GET /alert-rule/nameExists/:name`, alert-rule-get-basic-data. boolean.
- `POST /alert-rule/create`, alert-rule-update/delete-data, [needs user identity]. Body, all required:
  `{ name: string, chatApp: string (application id), query: ComplexCondition, users: string[] (addresses),
  isSendMail: boolean, editors: string[] (addresses) }`. The created Rule. (Body names differ from the Rule's fields.)
- `PUT /alert-rule/edit`, alert-rule-update/delete-data. Body as create + `_id: string`. `query` and `created_by` are NOT
  updated. The **pre-update** Rule or `null`.
- `GET /alert-rule/changeIsSendMail?name&isSendMail`, alert-rule-update/delete-data. `isSendMail` boolean ("query booleans
  may 400; test before use"). The **pre-update** Rule or `null`.
- `DELETE /alert-rule/:name`, alert-rule-update/delete-data. The deleted Rule or `null`.

## Notifications: /alert (p. 19-20)
All endpoints resolve the caller's address, so all are [needs user identity].
**Notification**: `_id`, `url` (e.g. `http://localhost:3000/chatroom/<chatroomId>`), `users` string[] (emails), `readBy` [],
`alertRuleName`, `createdAt`, `updatedAt`.
- `GET /alert/notReadenCount`, alert-get-basic-data. A number, my unread count, e.g. `5`.
- `GET /alert?limit&skip?&isReaden?`, alert-get-basic-data. `limit` is **required**; `isReaden` boolean, currently ignored by
  the service. Notification[], newest first.
- `POST /alert/markReaden`, alert-update/delete-data. Body `{ alertId: string }`. The **pre-update** Notification or `null`.
- `GET /alert/markAllReaden`, alert-update/delete-data (a GET that mutates). The update result:
  `{ "acknowledged": true, "modifiedCount": 4, "matchedCount": 4, "upsertedCount": 0 }`.

## Users and aliases: /user, /nickname (p. 20-22)
- `GET /user?applicationId&search?&skip?&limit?`, user-get-full-data. `applicationId` is **required** and must be in scope,
  else `[]`. `{ _id, original_id, display_name, username, nickname, isPinned }[]`, pinned first.
- `GET /user/:id`, user-get-full-data. User or `null`.
- `POST /user/ids`, user-get-full-data. Body `{ ids: string[] }` (a single string is auto-wrapped). User[]; out-of-scope ids
  are silently dropped.

**Alias**: `_id`, `contact_id`, `nickname`, `creation_user` email, `last_updated`, `creation_date`, `is_deleted` boolean.
- `GET /nickname/:id/nicknames`, nickname-get-basic-data. `:id` = user id. Alias[].
- `POST /nickname/createNickname`, nickname-update/delete-data. Body `{ nickname, contactId }`. The created Alias.
- `POST /nickname/updateNickname`, nickname-update/delete-data. Body `{ nicknameId, newNickname }`. The updated Alias.
- `POST /nickname/deleteNickname`, nickname-update/delete-data. Body `{ nicknameId }`. The Alias with `is_deleted: true`.

## Pinned items: /pinned-app, /pinned-contact (p. 22)
No group (needs scope).
- `POST /pinned-app/:id/toggle`: `:id` = application id, must be in scope **else 403**. Application + `isPinned` (new state).
- `POST /pinned-contact/:id/toggle`: `:id` = user id. User + `isPinned` (new state).

## Text summaries: /summaries (p. 22-23)
Group summaries-get-basic-data.
- `POST /summaries/getSummary`. Body `{ chatroomId: string, days: number (1-4), includeAttachments?: boolean (default false) }`.
  Returns `{ header: string, body: { text: string, messageIds: string[] }[] }`; a fixed "no items to summarize" header when empty.
- `POST /summaries/feedback`. Body, all required: `{ chatroomId: string, days: number (1-4), createdAt: number (ms timestamp),
  summaryHeader: string, summaryBody: string[], isPositive: boolean }`. Returns the stored feedback message.

## Preferences: /preferences (p. 23-24)
No group. Per-user settings row, created on first read.
- `GET /preferences`: `{ username: string, enableSmartSummaries: boolean, showHeadingPreview: boolean,
  includeAttachments: boolean, daysRange: number }`. Example values: `true`, `true`, `false`, `2`.
- `POST /preferences/update`: body = any subset of the same fields (empty body = no change). The updated row, same shape.

## Directory lookup: /kartoffel (p. 24)
- `GET /kartoffel/search/:query`, kartoffel-get-basic-data. `:query` = name to look for. `{ fullName: string, mail: string }[]`.
- `POST /kartoffel/search/mail`, kartoffel-get-basic-data. Body `{ mails: string[] }`. Matching `{ fullName, mail }` entries,
  flattened.
- `GET /kartoffel/search/mail/:mail`, no group. The full directory entry as stored (includes `id`, `mail`, `fullName`,
  `displayName` plus organizational fields).

## Version info: /whats-new (p. 24)
- `GET /whats-new`: `{ currentVersion, hasNewContent }`, e.g. `{ "currentVersion": "1.4.2", "hasNewContent": true }`.
- `POST /whats-new/acknowledge`: `true`; marks the current version as seen for the user.

## Admin and management: /auth, /api-keys, /permissions (p. 24-25)
"API key only" = the route accepts API-key auth exclusively and requires the `admin` group.
- `GET /auth/me`, any valid auth, no group. `{ email: string, username: string, userType: string }`.
- `GET /auth/impersonate/:username`, API key only, admin. A signed session token (string); 401 if the user has no permissions.
- `POST /api-keys`, API key only, admin. Body `{ owner: string, description: string, groups?: string[], allowedApps?: string[],
  rateLimitWindowSeconds?: number, rateLimitMaxRequests?: number }`. Key metadata including the key itself (shown once).
- `GET /api-keys`, API key only, admin. Parameters in the **body** of a GET: `{ owner: string }`. Key metadata[] without secrets.
- `POST /api-keys/revoke/:keyId`, API key only, admin. `{ success: true }`.
- `GET /permissions/by-application?applicationId`, admin user type + permissions-get-basic-data. The permission document;
  404 if missing.
- `POST /permissions`, admin user type + permissions-update/delete-data. Body, all required: `{ applicationId: string,
  permissionName: string, isProcedure: boolean, isTzefa: boolean }`. Succeeds with an empty body.

## Group cheat sheet (p. 25-27)
Repeats the groups listed on each endpoint above. No group: `POST /message/update-reads` (needs user identity),
`GET /message/get-reads/:messageIds`, pinned toggles, preferences, version info, `GET /auth/me`, and "directory lookups",
which the sheet also lists under kartoffel-get-basic-data (the document contradicts itself there).

## Integration notes (p. 27)
- `limit` is required on `GET /alert` and `GET /alert-rule` (unlike other list endpoints).
- Send booleans in request bodies, not query strings: query booleans can fail validation.
- `PATCH /queues/:id`, `PUT /alert-rule/edit`, `POST /alert/markReaden`, `GET /alert-rule/changeIsSendMail` return the
  **pre-update** document.
- Not found is often `null` / `[]` / `{}` rather than 404.
- [needs user identity] endpoints require the `x-username` header alongside the API key.
- Route and field names must be used exactly as written, including `notReadenCount`, `markReaden`, `markAllReaden`,
  `edited_datatime`.
- JSON examples are illustrative: values are placeholders, field names and structure are exact.
