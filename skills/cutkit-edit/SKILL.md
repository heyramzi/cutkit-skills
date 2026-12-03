---
name: cutkit-edit
description: Edit a recorded CutKit take through its transcript. Use when someone asks you to cut, tighten, trim or clean up a video they recorded in CutKit, strike filler words or retakes, bring words back, add text, a lower third, a zoom, an image or music to a take, fix a word's spelling, change captions, the export ratio, colour, speed, the background or the framing, or undo what an agent changed. Covers reading the transcript, planning, one edit_project batch, reading the project back and reporting each change.
---

# CutKit edit

CutKit records a take on the iPhone and keeps it as a hosted project: the words of the take, the struck spans and the layers on top. You change it the way you'd edit a text file. Strike words and they're cut from the video. Add a layer over some words and it shows while they're said. The phone shows your edit the next time CutKit opens.

You never touch the video file. You send one batch of ops, the server checks it whole, and it lands or it doesn't.

The batch reaches everything the phone's editor changes but re-recorded lines and switched-off tracks, so you can finish a take with no phone: `set_word`, `set_captions`, `set_ratio`, `set_adjust`, `set_noise`, `set_speed`, `set_cutout` and `set_framing` sit beside the word and layer ops.

This sits beside the [cutkit skill](https://getcutkit.com/skills/cutkit/SKILL.md), which covers connecting. For motion overlays, also load [cutkit-motion](https://getcutkit.com/skills/cutkit-motion/SKILL.md). Every op and field is in [references/ops.md](references/ops.md).

## Tools

| MCP tool | REST | CLI |
| --- | --- | --- |
| `list_projects` | `GET /api/v1/projects` | `cutkit-scripts projects` |
| `get_project` | `GET /api/v1/projects/{id}` | none, use MCP or REST |
| `get_transcript` | `GET /api/v1/projects/{id}/transcript` | `cutkit-scripts transcript <id or title>` |
| `edit_project` | `POST /api/v1/projects/{id}/edits` | `cutkit-scripts edit <id or title> --file batch.json`, or `--strike 4-9 --restore 12` by word number |
| none | `DELETE /api/v1/projects/{id}` | `cutkit-scripts rm-project <id or title>` |
| none | none | `cutkit-scripts upload <movie>` and `cutkit-scripts export <id or title> --out final.mp4`, on a Mac |

## From a movie to the finished video, on a Mac

On an Apple-silicon Mac with the CutKit iPhone app installed and signed in, the CLI does the whole trip with no phone:

1. `cutkit-scripts upload take.mov` hands the movie to the app, which transcribes it and puts it on the web titled `take`. It waits until the preview is up and prints the project id.
2. Edit it with the loop below.
3. `cutkit-scripts export <id> --out final.mp4` has the app render the take from its original with every edit and layer, then copies the file out. A take recorded on an iPhone exports only once its original is in iCloud (Keep originals in iCloud); otherwise it fails with `not_on_this_device`.

`rm-project` takes a project off the web. The phone keeps the take and can put it back. Only do it when asked.

## First, check the plan

Hosted projects need CutKit Pro or the free trial. Call `list_projects` first. If it answers `402` with `projects_need_pro`, stop. Tell the person once, in one line: editing takes in CutKit needs Pro or the 7 day trial, at https://getcutkit.com/app/pro. Don't retry, and don't call another project tool. Script tools still work.

If the tools aren't there at all, CutKit isn't connected, or the account is free and the server hides them. Send the person to https://getcutkit.com/app/connect.

## The loop

1. **Pick the take.** `list_projects` lists takes newest change first, with ids and versions. "My last take" is the first line. When two titles could fit, ask which.
2. **Read the project.** `get_project` gives the version, each layer's id, kind, name and words, and the take's settings: music, captions, ratio, colour, noise, clip speeds, cutout and framing. Note the version. You'll send it as `baseVersion`.
3. **Read the whole transcript.** `get_transcript` numbers every word, `12:so`. Struck words sit in brackets, `[3:um#2]`. A word said more than once carries its count, `so#3`, and you address it as `["so", 3]`. Struck words still count, so never skip them when you count.
4. **Plan in the chat.** List what you'll strike and what you'll add, by word number, before you send anything. Keep it short. This is the moment the person can stop you.
5. **Send one batch.** Put every change in one `edit_project` call with `baseVersion` set to what you read. One batch costs 1 of 100 edits a day, however many ops it holds (up to 200).
6. **Read it back.** Call `get_project` and `get_transcript` again. Check that:
   - the version went up by exactly 1,
   - every word you struck is in brackets now, and nothing else is,
   - every layer you added is listed with its `agent:` name over the words you meant.
   If any of that is wrong, fix it with a second batch. Don't report until it's right.
7. **Report.** Say the version before and after, how many words you struck and roughly how many seconds that cut, and each layer by name, kind and the words it spans. Tell them the phone shows it on the next open.

## Address words by text

Words are `["text", occurrence]`. `["um", 2]` is the second "um" in the whole take, struck or not. A phrase works too, `["so the thing is"]`, and covers every word in it. Matching ignores case and punctuation. Occurrence 1 is the default.

Use phrases for long strikes. `["I mean we tried that and it didn't work"]` is one op and can't drift by a word. If the same phrase is said twice, add its occurrence.

## Name your layers

Name every layer you add `agent:<purpose>`, like `agent:lower-third-name` or `agent:zoom-demo`. Then:

- To undo all your own layers, send `{"op": "remove_layer", "namePrefix": "agent:"}`. Layers the person made on the phone have no name, so this never touches them.
- To undo one, remove it by `id`.
- Never remove or update a layer you didn't add unless the person asks for that one by name.

## What to strike

- Filler: `um`, `uh`, `erm`, and `like` or `you know` when they carry no meaning. Read the sentence without the word first.
- Retakes: when a sentence starts, stops and starts again, strike the first try and keep the last one. The person said it again because the first was wrong.
- Dead air words: "OK so", "right, let me start again", a count in.
- Keep whole sentences whole. Cutting mid-clause makes a jump the viewer hears.

When unsure, leave it. A filler word left in costs less than a meaning cut out. `restore` with the same words brings anything back.

## Example batch

```json
{
  "projectId": "9F1C2E4A-0000-4000-8000-0000000000A1",
  "baseVersion": 4,
  "ops": [
    { "op": "strike", "words": ["um", 1] },
    { "op": "strike", "words": ["um", 2] },
    { "op": "strike", "words": ["so today I want to so today", 1] },
    {
      "op": "add_layer",
      "kind": "text",
      "words": ["I'm Maya"],
      "text": "Maya Lee",
      "presetID": "lowerThird",
      "name": "agent:lower-third-name"
    },
    { "op": "add_layer", "kind": "zoom", "words": ["look at this number"], "scale": 1.4, "name": "agent:zoom-number" }
  ]
}
```

The answer lists each op: `3. strike: ok`, `4. add_layer: ok, layer 1B2C...`. Keep the layer ids for your report.

## When a batch is refused

Nothing lands, the version stays, and the answer says which op failed and why, like `2. strike: refused, words_not_found: "um" is said 3 times, not 4.` Fix that op and send the whole batch again. Codes are in [references/ops.md](references/ops.md).

| Error | What to do |
| --- | --- |
| `402 projects_need_pro` | Stop. Tell the person once that it needs Pro or the trial. |
| `403 agent_access_off` | Stop. Ask them to turn on Agent access in the CutKit app, Settings, then try again. |
| `404 project_not_found` | Call `list_projects` and use a current id. |
| `409 busy` | The project kept changing. Read it again and resend. |
| `409 phone_update_needed` | The phone's CutKit is too old to land an op in the batch. Stop. Ask them to update CutKit on the iPhone and open the project there once, then resend. strike, restore, layers, `add_motion` and `set_music` with only file, volume and credit still land. |
| `429` | Today's 100 edits are used. The message says when the next one opens. Stop and tell them. |

## Privacy

The take's words and edits live on getcutkit.com. The video itself stays on the person's devices, plus a short-lived preview. Read only the takes you were asked about.
