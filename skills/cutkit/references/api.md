# CutKit API reference

Base URL `https://getcutkit.com`. JSON in and out. CORS is open to every origin, since the key rides in a header and never a cookie. The machine-readable spec is https://getcutkit.com/openapi.json (OpenAPI 3.1).

## Auth

All calls except the phone's `POST /api/v1/keys`, `GET /api/v1/templates` and `GET /api/v1/templates/{id}` need `Authorization: Bearer <token>`. The token is one of these:

- **API key.** `ck_` then 43 letters, digits, dashes or underscores. The person copies it in the iPhone app under Settings, Agent access. Rotating it stops the old key at once.
- **OAuth access token.** What the MCP connector gets when the person signs in and presses Allow. OAuth 2.1, public clients, PKCE S256 required, one scope: `scripts`. Access tokens last an hour, with rotating refresh tokens.
  - Discovery: `/.well-known/oauth-authorization-server`
  - Protected resource: `/.well-known/oauth-protected-resource/mcp`
  - Authorize: `https://getcutkit.com/app/authorize`
  - Token and refresh: `https://getcutkit.com/oauth/token`
  - Dynamic registration: `https://getcutkit.com/oauth/register`. A client with a Client ID Metadata Document can use its URL as the `client_id` instead.

A 401 carries a `WWW-Authenticate` header. On `/mcp` it points at the protected resource metadata, which is how an MCP client knows to start OAuth.

## The script object

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | 8 to 64 of `A-Z a-z 0-9 _ -`. A UUID when you don't choose one. |
| `title` | string | One line, at most 200 characters. Empty or missing takes the body's first line, cut at 80. |
| `body` | string | The words read out loud. At most 200,000 characters. `\r\n` becomes `\n`, and the ends are trimmed. Empty on a deleted script. |
| `pinned` | boolean | Pinned scripts sit at the top of the library. |
| `labels` | string[] | Groups shown in the library, at most 20 a script and 24 characters each. Case-insensitively unique. |
| `status` | string | `draft`, `to_record`, `recorded` or `archived`. Archived is hidden from the library, not deleted. |
| `words` | integer | Read only. The body split on whitespace, the same count the phone uses for reading time (about 140 words a minute). |
| `created_at`, `updated_at` | string | ISO 8601, set by the server. |
| `deleted` | boolean | Only ever true in an answer to `?since=`. |

Input objects take only `title`, `body`, `pinned`, `labels` and `status` (plus `id` on POST). Any other field is refused.

## Scripts

### `GET /api/v1/scripts`

Without `since`: the live scripts, pinned first, then newest.

With `?since=<ISO 8601>`: every script that changed at or after that instant, deleted ones included (`deleted: true`), oldest first.

```json
{ "scripts": [ { "id": "...", "title": "...", "body": "...", "pinned": false, "words": 8, "created_at": "...", "updated_at": "...", "deleted": false } ],
  "server_time": "2026-09-29T18:10:00.000Z" }
```

To keep a copy in step, save `server_time` and pass it back as `since` next time. Applying a change twice is harmless.

Errors: `400 invalid_since`, `401`.

### `POST /api/v1/scripts`

Body: `{ "body": "...", "title"?: "...", "pinned"?: false, "id"?: "..." }`. `body` is required.

Answers `201 { "script": {...} }`. Send your own `id` to make a retry safe: a second POST with a live id answers `409 already_exists`.

Errors: `400`, `401`, `403 script_limit` (the free plan holds 1 script), `409 already_exists`, `409 library_full`.

### `GET /api/v1/scripts/{id}`

Answers `200 { "script": {...} }`. Errors: `401`, `404 not_found`.

### `PUT /api/v1/scripts/{id}`

Creates or replaces the script with this id. Body: `{ "body": "...", "title"?: "...", "pinned"?: false }`, with `body` required. Omitting `pinned` sets it to false. A missing or deleted script is made.

Answers `200` when it replaced one, `201` when it made one. The phone uses this, with its own ids, so a script made offline lands once however often the push is retried. The last write wins. Making a script counts against the free plan's 1 script, the same as POST; replacing a live one never does.

Errors: `400`, `401`, `403 script_limit`, `409 library_full`.

### `PATCH /api/v1/scripts/{id}`

Changes only the fields you send: any of `title`, `body`, `pinned`, `labels`, `status`. `labels` replaces the whole list. Answers `200 { "script": {...} }`.

Errors: `400`, `401`, `404 not_found` (missing or deleted).

### `DELETE /api/v1/scripts/{id}`

Answers `204`. Leaves a tombstone, so a sync with `since` learns the script went. Deleting twice is fine.

Errors: `401`, `404 not_found` (no script ever had that id).

## Labels

### `GET /api/v1/labels`

The labels in use: `{ "labels": [ { "label": "Sales", "scripts": 4, "color": "teal" } ] }`. `color` is null when none is set.

### `PUT /api/v1/labels/{name}/color`

Body `{ "color": "teal" }`, or `{ "color": null }` to clear it. One color per label, the same on the phone and the web. Answers `{ "label", "color" }`.

### `PATCH /api/v1/labels/{name}`

Body `{ "name": "New" }`. Renames the label on every script that has it, merging into a label that already exists. Answers `{ "changed": N }`, or 404 `not_found` when no script has it. Each script changed is stamped, so a phone syncing with `since` picks it up.

### `DELETE /api/v1/labels/{name}`

Takes the label off every script. The scripts stay. Answers `{ "changed": N }`.

## Templates

The template library is what the app offers when you start a script. Each one pairs an opening line (`template`, the first 3 seconds) with a re-hook (`rehook`, a new reason to stay halfway). Templates sit in families named for the opening, like `promise` or `question`.

### `GET /api/v1/templates`

No key needed. `?family=<id>` narrows it.

```json
{ "families": [ { "id": "promise", "label": "Promise", "blurb": "Name the result they get, up front." } ],
  "templates": [ { "id": "only-tool-you-need", "family": "promise", "name": "Only tool",
               "template": "This is the only [thing] you need to [result].",
               "rehook": "Here's [the proof] after [duration]: [what they can see].", "why": "...",
               "examples": [ { "opening": "...", "rehook": "..." } ], "watchOut": "..." } ] }
```

Errors: `400 invalid_family`.

### `GET /api/v1/templates/{id}`

No key needed. Answers `{ "template": {...}, "family": {...} }`. Errors: `404 unknown_template`.

### `POST /api/v1/templates/{id}/scripts`

Adds a script built on that template, the same draft the app makes. The opening line goes first and its re-hook goes in the middle, with a `[bracket]` for every beat you still have to write. The title is the template's name unless you send one. The JSON body is optional: `title`, `pinned`, `labels`, `status`. Sending `body` is refused, because the body comes from the template.

Answers `201 { "script": {...} }`. Errors: `400`, `401`, `404 unknown_template`, `409 library_full`.

## Script check

### `POST /api/v1/check`

Body `{ "body": "..." }` (15 to 15,000 words) or `{ "id": "..." }` for a saved script. It's read only and saves nothing, with a cap of 100 a day per library. It checks craft and never predicts views.

```json
{ "passed": 7, "total": 9, "score": 76, "grade": "A", "estimatedSeconds": 41, "openingFamily": "promise",
  "items": [ { "id": "rehook", "label": "Re-hook in the middle", "pass": false, "confidence": 0.9,
               "fix": "Add a fact, a question or a flip in the middle.", "templateIds": ["price-showdown"] } ],
  "platforms": [ { "platform": "shorts", "ok": false, "note": "..." } ], "model": "...", "checkedAt": "..." }
```

- `score` is 0 to 100, with the opening weighted heaviest. It's a craft count, not a forecast.
- `grade` is the score as a school letter for people: A+ from 80, a step every 4 points, F under 36. It reads the score and nothing else.
- `items` has 9 entries. A failing one carries a `fix` and `templateIds`, the ids of templates that fit, which you can look up with `GET /api/v1/templates/{id}`.
- `confidence` under 0.6 is a close call. Don't rewrite a good line over it.
- `format` is `short`, `long_short` (a short past the platform limits) or `long`. Long form gets `platforms: []`, a `lengthNote`, and no `ask` item.

The check needs CutKit Pro or a trial. A key no account owns gets `401 account_required` (sign in on the phone first), and a free account gets `403 coach_needs_pro`. The same goes for `POST /api/v1/rewrite`. The rewrite takes what the check takes, up to 15,000 words. Past 2,000 it rewrites the script in parts of about 1,000 words, joins them in order and checks the whole.

Errors: `400 too_short`, `401 account_required`, `403 coach_needs_pro`, `413 too_long` (past 15,000 words), `429 check_limit`, `503 check_unavailable` (wait a moment and retry).

**Iterate.** Check, read the failing items, apply each `fix` (use a template from `templateIds` when one is listed), save with PATCH, then check again. You're done when nothing you care about still fails, or when what still fails would need you to invent facts. The [script check skill](https://getcutkit.com/skills/cutkit-script-check/SKILL.md) has what each item wants.

## Keys and the library

### `GET /api/v1/me`

Which library the token opens and how many live scripts it holds.

```json
{ "library": { "id": "uuid", "key_hint": "ck_abcd…wxyz", "created_at": "...", "rotated_at": null }, "scripts": 12 }
```

`key_hint` is the key's first 7 and last 4 characters.

### `DELETE /api/v1/me`

Deletes the library, every script in it and the key. Nothing is kept. The app calls this when somebody turns agent access off. Don't call it for the person unless they ask in so many words.

### `POST /api/v1/keys/rotate`

Same scripts, new key. Answers `200 { "key": "ck_...", "library": {...} }`. The old key stops working in the same moment. A rotation you make also drops the library's OAuth connections, so connected apps have to sign in again. Only a rotation from the signed-in phone keeps them.

### `POST /api/v1/keys`

The iPhone app's call, not yours. It makes a new, empty library and its key, shown once: `201 { "key": "ck_...", "library": {...} }`. The phone proves itself with App Attest, or sends its signed-in token; anything else gets `401 app_attest_required`. At most 5 an hour from one address (`429 rate_limited`, with `Retry-After: 3600`). It never opens somebody's existing library.

## MCP

Remote server: `https://getcutkit.com/mcp`, Streamable HTTP, stateless JSON. It speaks protocol versions `2026-07-28`, `2025-11-25`, `2025-06-18`, `2025-03-26` and `2024-11-05`. Every call, `initialize` included, needs a sign in or an API key.

Local server: `cutkit-scripts mcp`, newline-delimited JSON-RPC on stdio, with the key from `CUTKIT_API_KEY`.

The local server relays every tool call to the remote one with your key, so both list the same 13 tools and answer the same way:

| Tool | Input | Result text |
| --- | --- | --- |
| `list_templates` | `{ "family"? }` | Grouped by family, each line `  id  Name: template / rehook`. `structuredContent` has `families` and `templates`. |
| `get_template` | `{ "id" }` | The opening line and its re-hook, why it works, 2 examples and what goes wrong. `structuredContent` has `template` and `family`. |
| `start_from_template` | `{ "templateId", "title"?, "pinned"?, "labels"? }` | `Added "Title", id ID, from the X template. ...` then the draft body. |
| `check_script` | `{ "body" }`, `{ "id" }` or `{ "title" }` | `Grade A, 76/100. ...`, then each failing check with its fix and the templates that fit, then the full result as a JSON block. `structuredContent.check` has the same object. |
| `list_scripts` | `{}` | One line per script: `Title  [id]  N words  pinned  <status>  <labels>`. `structuredContent.scripts` has the objects without bodies. |
| `get_script` | `{ "id" }` or `{ "title" }` | `# Title` then the body. Title matches without regard to case, newest wins on a tie. |
| `create_script` | `{ "body", "title"?, "pinned"?, "labels"?, "status"? }` | `Added "Title" (N words), id ID. ...` |
| `update_script` | `{ "id", "title"?, "body"?, "pinned"?, "labels"?, "status"? }` | `Updated "Title" (N words).` |
| `delete_script` | `{ "id" }` | `Deleted ID.` |
| `list_labels` | `{}` | One line per label with its script count. |
| `rename_label` | `{ "from", "to" }` | `Renamed "A" to "B" on N scripts.` |
| `delete_label` | `{ "label" }` | `Removed "A" from N scripts.` |
| `set_label_color` | `{ "label", "color" }` (`null` clears it) | `"A" is teal now.` |
| `get_profile` | `{}` | `about: ...`, `audience: ...`, `offer: ...`. `structuredContent.profile` has the object. |
| `set_profile` | `{ "about"?, "audience"?, "offer"? }` (up to 1,200 characters each, `""` clears one) | `Saved.` then the profile. |

A tool's refusal comes back as a result with `isError: true` and the message as text, not as a protocol error. MCP-only codes: `missing_id` (no id or title), `unknown_tool`.

## CLI

`cutkit-scripts` is a Node script with no dependencies (`ios/cli/cutkit-scripts.mjs` in the CutKit repo, its modules in `ios/cli/lib/`). It runs from a checkout or a symlink into one, on Node 24 or later.

```
cutkit-scripts list [--label L] [--archived] [--all]   archived are hidden unless asked for
cutkit-scripts show <id|title>                    print one script's body
cutkit-scripts push <file|-> [--title "T"] [--replace <id|title>] [--pin] [--label L]... [--archive]
cutkit-scripts set <id|title> [--title T] [--body <file|->] [--pin|--unpin] [--label L]... [--archive|--unarchive]
cutkit-scripts pin | unpin | archive | unarchive <id|title>
cutkit-scripts label | unlabel <id|title> <label>...   add or drop labels on one script
cutkit-scripts labels                             every label, its script count and color
cutkit-scripts label-color <label> <color|none>   set or clear a label's color
cutkit-scripts templates [--family F]             the template library, each line led by its id
cutkit-scripts template <templateId>              one template in full
cutkit-scripts start <templateId> [--title T] [--pin] [--label L]...   a new script from a template
cutkit-scripts check <id|title> | --file <path> | -   grade and score first, then each failing check and its fix
cutkit-scripts rename-label <from> <to>           on every script; onto an existing label merges
cutkit-scripts rm-label <label>                   off every script, the scripts stay
cutkit-scripts rm <id|title>                      delete one script
cutkit-scripts profile                            who you are, who it's for, what you sell
cutkit-scripts profile set [--about T] [--audience T] [--offer T]   only the fields you pass; @path reads a file
cutkit-scripts whoami                             which library the key opens
cutkit-scripts mcp                                run as an MCP server on stdio
cutkit-scripts help
```

- `push` reads a file, or stdin with `-`. If a script with the same title exists, it updates that one and never adds a copy. `--replace` patches a named script, which is how you retitle one. `--pin` keeps it on top.
- `--json` answers with one JSON value on stdout. A refusal is `{"error": {"code", "message"}}` with exit code 1.
- `check` reads stdin when you pass `-`, or when you pipe text in with no argument. With `--json` it prints the raw result, the same object as `POST /api/v1/check`.
- Env: `CUTKIT_API_KEY` is required for every command but `help`, `templates` and `template`. `CUTKIT_API_URL` defaults to `https://getcutkit.com`.
- CLI-only codes: `network_error`, `request_failed`.

## Error codes

Every REST refusal has this shape:

```json
{ "error": { "code": "invalid_key", "message": "That API key isn't valid. It may have been rotated in the app.", "docs": "https://getcutkit.com/docs/api" } }
```

| Status | Codes |
| --- | --- |
| 400 | `invalid_json`, `invalid_body`, `missing_body`, `invalid_title`, `title_too_long`, `body_too_long`, `invalid_pinned`, `invalid_labels`, `invalid_status`, `invalid_id`, `invalid_since`, `invalid_family`, `too_short` |
| 401 | `missing_key`, `invalid_key`, `invalid_token` |
| 404 | `not_found`, `unknown_template` |
| 409 | `already_exists`, `library_full` |
| 413 | `too_long` |
| 429 | `rate_limited`, `check_limit` |
| 500 | `not_configured`, `internal` |
| 503 | `check_unavailable` |

## Limits

- Title: 200 characters. Body: 200,000 characters.
- 2,000 live scripts per library.
- 5 new libraries an hour from one address.
