---
name: cutkit-motion
description: Add motion graphics to a recorded CutKit take. Use when someone asks for a lower third, title card, stat counter, list, quote card, callout arrow, logo sting or subscribe button on their video, wants graphics in their brand colours, or asks whether a graphic has rendered. Covers the 8 graphic presets, filling their params, placing them on the words, and checking each render landed.
---

# CutKit motion

A motion graphic is an animated card CutKit draws for you: a name plate, a counter, a list that lands point by point. You pick a preset, fill its params, and put it over the words where it should show. CutKit renders it once and the phone lays it over the video on export.

This builds on [cutkit-edit](https://getcutkit.com/skills/cutkit-edit/SKILL.md): read that first for the loop, word addressing and `agent:` names. Each preset's params are in [cutkit-edit's ops reference](https://getcutkit.com/skills/cutkit-edit/references/ops.md#motion-presets). With the plugin installed, it's at `cutkit-edit/references/ops.md`.

## The presets

| Preset | Use it for | Required params |
| --- | --- | --- |
| `lower-third` | Who's talking, the first time they say their name | `title`, plus `subtitle` for the role |
| `title-card` | A chapter break, or the title at the start | `title` |
| `callout-arrow` | Pointing at something on screen | `title`, `target` `{x, y}` from 0 to 1 |
| `stat-counter` | A number that matters, counting up | `title`, `value` |
| `list-reveal` | Up to 8 short points, one after another | `title`, `items` |
| `logo-sting` | Opening or closing on a logo | `title` |
| `subscribe-nudge` | The ask at the end | `title` |
| `quote-card` | A quote held long enough to read | `title` (the quote), `attribution` |

If your client lists a `list_graphic_presets` tool, call it: it's the live catalog. If not, the table above and the ops reference are current.

## The loop

1. **Check the plan.** Motion graphics need CutKit Pro or the trial, and an account. `402 projects_need_pro`, `403 motion_needs_pro` or `401 account_required` mean stop and tell the person once what they need (https://getcutkit.com/app/pro). Don't retry.
2. **Read the take.** `get_project` for the version and the layers already there, then `get_transcript` for the words.
3. **Fill the params from what's true.** Take names, roles, numbers and quotes from the transcript or from the person. Never invent a stat or a job title. Keep titles short: a lower third reads in about a second, so 2 to 4 words.
4. **Pick the brand.** If the person gave you colours or a site, pass `brand` as an object, `{"name": "Acme", "colors": {"primary": "#FF5A1F", "accent": "#FFD23F"}}`. Fields you leave out keep CutKit's neutral default. With nothing to go on, leave `brand` out. Use the same `brand` on every graphic in a take, or they won't look like one set.
5. **Place it on the words.** `words` is the stretch the graphic shows over, `["I'm Maya, I run the studio"]`. Put a lower third on the name, a stat counter on the sentence with the number, a title card on the first words of the chapter. The preset's own length comes from the brand's timing, so pin `seconds` only when the words run much longer or shorter.
6. **Send it in one batch** with everything else, each op named `agent:<purpose>`:

```json
{
  "projectId": "9F1C2E4A-0000-4000-8000-0000000000A1",
  "baseVersion": 5,
  "ops": [
    {
      "op": "add_motion",
      "preset": "lower-third",
      "params": { "title": "Maya Lee", "subtitle": "Founder, Brew Lab" },
      "words": ["I'm Maya"],
      "name": "agent:lower-third-name"
    },
    {
      "op": "add_motion",
      "preset": "stat-counter",
      "params": { "title": "glasses a week", "value": 140 },
      "words": ["a hundred and forty glasses"],
      "name": "agent:stat-glasses"
    }
  ]
}
```

7. **Check each render landed.** Call `get_project`. Each motion layer reads `motion <preset> <hash> rendered` or `render pending`. You can also ask `HEAD https://getcutkit.com/api/v1/motion/<hash>.mp4`: 200 is done, 404 is still pending.
8. **Report** each graphic: its name, preset, the words it sits on, and rendered or pending.

## A render can stay pending

The render starts after the batch lands and runs in the background. Server rendering is still being switched on, so for now a render can stay pending for a long time. That's fine:

- The layer is in the project either way. The phone shows the graphic once its file exists.
- Don't add the same graphic again to "retry". The same preset, params, brand and size always give the same hash, so a second copy only makes a second layer.
- Check once or twice, a minute apart. If it's still pending, say so in your report and move on.

## Changing a graphic

A graphic's params are baked into its hash, so `update_layer` can move it to other words but can't change its text. To change the text, remove the layer by `id` and add a new `add_motion`, in one batch.

## Rules

- One lower third per person, the first time they're named. Not every time.
- No more than one graphic on screen at once. Check the word ranges in `get_project` don't overlap.
- A graphic covers the face if you let it. `title-card`, `logo-sting` and `quote-card` fill the frame, so put them over a pause, a B-roll stretch or the very start and end.
- `invalid_motion` names the param that's wrong, like `params.value: expected number`. Fix it and resend the whole batch.
