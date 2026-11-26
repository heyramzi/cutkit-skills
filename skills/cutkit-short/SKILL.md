---
name: cutkit-short
description: Cut a long CutKit take into a 30 to 60 second short for TikTok, Reels or Shorts. Use when someone asks for a short, a clip, a teaser or a vertical cut from a video they recorded in CutKit, or says "make a 45 second short from my last take". Covers picking the clip, a hook in the first 3 seconds, striking the rest, one title, one lower third, captions, and reading the result back.
---

# CutKit short

A short is the best 30 to 60 seconds of a longer take. You don't export a new file. You strike everything outside the clip, so the take itself plays as the short, then add one title and one lower third. The person exports it from the phone.

Load [cutkit-edit](https://getcutkit.com/skills/cutkit-edit/SKILL.md) for the edit loop and [cutkit-motion](https://getcutkit.com/skills/cutkit-motion/SKILL.md) for the graphics. The hook rules come from [cutkit-script-check](https://getcutkit.com/skills/cutkit-script-check/SKILL.md). This skill is the order you use them in.

## Length

Count kept words, since the transcript has no times. People talk at about 2.5 words a second on camera:

| Target | Kept words |
| --- | --- |
| 30 seconds | about 75 |
| 45 seconds | about 110 |
| 60 seconds | about 150 |

TikTok and Shorts cap at 60 seconds and Reels at 90, so stay at 60 or under unless they ask.

## The loop

1. **Check the plan and pick the take.** `list_projects`. A `402 projects_need_pro` means stop and tell the person once that shorts need CutKit Pro or the trial, at https://getcutkit.com/app/pro. "My last take" is the first project listed.
2. **Read everything.** `get_project` (version, layers, captions on or off) and the whole `get_transcript`.
3. **Find the clip.** Look for one stretch that holds one idea from start to end and has a line worth opening on. Good openers state a result, a number, a mistake or a claim someone would argue with. Write down its first and last word numbers.
4. **Find the hook.** The first words a viewer hears must land in 3 seconds, so about 7 words. Apply cutkit-script-check's opening rules to the clip's first sentence:
   - 15 words or fewer, and the subject and the payoff are in it.
   - No greeting, no "so basically", "in this video", "today I'm going to", "let me tell you".
   - Doesn't hide the point ("wait till you see this") or open on a time and place ("last month I was...").
   If the clip's first sentence fails, look inside the clip for a stronger line and start there instead, or strike the weak lead-in words before it. You can't move words around. Strikes only take words out, in order.
5. **Strike the rest.** Strike everything before the clip and after it, plus filler, retakes and dead air inside it (cutkit-edit's rules). Use phrase strikes for long stretches so the batch stays small. Count the kept words against the table.
6. **End strong.** The last kept sentence should be short and specific, a line someone could quote. A summary or "thanks for watching" fails. Strike it and end on the line before.
7. **Add one title and one lower third.**
   - A `title-card` is full frame, so put it on the first 2 or 3 words after the hook, never on the hook itself. Or skip the full frame and use a text layer, `"presetID": "title"`, over the hook. Title text is 2 to 5 words: the subject, not a teaser.
   - A `lower-third` on the words where the person says their name, or the first sentence after the hook if they never do. Their name and role come from the transcript or from them, never made up.
   Use `add_motion` with the presets, named `agent:short-title` and `agent:short-lower-third`. Read cutkit-motion for params and brand.
8. **Send one batch.** Every strike and both graphics in one `edit_project`, with `baseVersion` set to what you read.
9. **Read it back.** `get_project` and `get_transcript` again. Check:
   - the version went up by 1,
   - the first unbracketed words are your hook,
   - the kept word count is in range,
   - both `agent:short-` layers are listed over the words you meant, and each motion layer's render is `rendered` or `render pending`.
   Fix anything off with one more batch before you report.
10. **Captions.** Captions are a switch on the phone, not an op. `get_project` says `Captions: on` or `off`. If off, tell the person to turn captions on in the CutKit editor before they export.

## Report

Write it like this, with real numbers:

> Cut "Cold brew at home" to a 47 second short (version 6 to 7). It opens on "Most cold brew tips don't matter." and ends on "It costs about a dollar a glass." I struck 412 words: the intro, the gear tour, and 9 fillers inside the clip.
>
> Layers:
> - agent:short-title, title-card "Cold brew at home" on "The right grind", render pending.
> - agent:short-lower-third, lower-third "Maya Lee, Brew Lab" on "I'm Maya", rendered.
>
> Captions are off. Turn them on in the editor before you export.

Name each layer, its preset, its words and its render state. Say what's pending. The person can undo all of it with one `remove_layer` on `agent:short-` and `restore` on the struck words, so tell them that if they ask.

## When it won't fit

- The take has no stretch of one idea that's 30 seconds long: say so and offer the best 20 seconds, or a different idea for a re-record.
- Every good opener is in the middle of a sentence: start on the sentence and strike its lead-in words. If that reads wrong out loud, pick another clip.
- The person wants two shorts from one take: a take holds one set of strikes, so it holds one short. Make the first, and tell them the second needs its own take.
