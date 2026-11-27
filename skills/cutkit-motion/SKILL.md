---
name: cutkit-motion
description: Add motion overlays to a recorded CutKit take. Use when someone asks for a lower third, title card, counter, list, quote, callout or logo sting on their video, wants graphics in their brand colours, or asks why an overlay doesn't show. Covers making the overlay on your own machine, exporting it with alpha, converting it to CutKit's stacked-alpha MP4, uploading it, placing it on the words, and reading it back.
---

# CutKit motion

A motion overlay is a short transparent video you make on the person's machine. Think of a name plate, a counter, or a list that lands point by point. You upload the file to CutKit, then put it over the words where it should show. The phone lays it over the take on export. CutKit doesn't draw or render graphics itself, so the look is yours to make.

This builds on [cutkit-edit](https://getcutkit.com/skills/cutkit-edit/SKILL.md): read that first for the loop, word addressing and `agent:` names. The `add_motion` fields are in [cutkit-edit's ops reference](https://getcutkit.com/skills/cutkit-edit/references/ops.md#motion-overlays). With the plugin installed, it's at `cutkit-edit/references/ops.md`.

## The loop

1. Check the plan. Overlays need CutKit Pro or the trial, and an account. `401 account_required` or `403 motion_needs_pro` mean stop and tell the person once what they need (https://getcutkit.com/app/pro). Don't retry.
2. Read the take. `get_project` for the version and the layers already there, then `get_transcript` for the words.
3. Write the overlay's text from what's true. Names, roles, numbers and quotes come from the transcript or from the person. Never invent a stat or a job title. Keep it short: a lower third reads in about a second, so 2 to 4 words.
4. Make it at 1080 by 1920 and 30 fps, on a transparent background. CutKit takes are vertical phone recordings. Ask the person if theirs isn't. See [Making the overlay](#making-the-overlay).
5. Convert it to the stacked-alpha MP4. See [The file CutKit takes](#the-file-cutkit-takes).
6. Upload it and keep the hash it answers. See [Upload](#upload).
7. Place it with `add_motion`, in one batch with everything else. See [Place it](#place-it).
8. Read it back. `get_project` lists each motion layer as `motion "<label>" <hash> stored`. `file gone, upload it again` means the file expired: upload the same file again and it comes back under the same hash.
9. Report each overlay: its name, label, the words it sits on, and its hash.

## Making the overlay

Use what the person already has. Any of these works:

- Motion Canvas (MIT licence). Animate the scene with no background and export a PNG image sequence.
- An HTML page with a canvas or CSS animation, captured with Playwright. Drive the time yourself (pause the animation and set each frame's time), then `page.screenshot({ path: "frames/frame-0001.png", omitBackground: true })` once per frame. Playwright's video recording drops the alpha, so take screenshots.
- ffmpeg alone, for plain text. Draw the colour on one input and the shape of the graphic, white on black, on another, then join them with `alphamerge`. The matte input is the alpha, so a grey box (`0x808080`) is half see-through:

```bash
ffmpeg -f lavfi -i "color=c=0xFF5A1F:s=1080x1920:r=30:d=3,drawtext=text='Maya Lee':fontcolor=white:fontsize=110:x=140:y=1350" \
  -f lavfi -i "color=c=black:s=1080x1920:r=30:d=3,drawbox=x=90:y=1300:w=900:h=220:color=0x808080:t=fill,drawtext=text='Maya Lee':fontcolor=white:fontsize=110:x=140:y=1350,format=gray" \
  -filter_complex "[0:v][1:v]alphamerge,format=yuva444p10le" \
  -c:v prores_ks -profile:v 4444 -pix_fmt yuva444p10le overlay.mov
```

Remotion works too, only if the person holds their own Remotion licence.

Whatever you use, export with the alpha kept: ProRes 4444 (`.mov`), VP9 WebM with alpha, or the PNG sequence itself.

## The file CutKit takes

CutKit takes a stacked-alpha MP4: H.264, twice the frame's height. The top half is the colour, premultiplied (already multiplied by its alpha, so it sits on black). The bottom half is the alpha as grey: white is solid, black is clear. A 1080 by 1920 overlay becomes a 1080 by 3840 file.

This turns a ProRes 4444 `overlay.mov` into `overlay-stacked.mp4`:

```bash
ffmpeg -i overlay.mov -filter_complex "[0:v]format=rgba,premultiply=inplace=1,format=rgba,split[c][m];[c]format=rgb24[colour];[m]alphaextract,format=rgb24[matte];[colour][matte]vstack,format=rgb24,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[out]" \
  -map "[out]" -c:v libx264 -crf 18 -preset slow \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -movflags +faststart -an overlay-stacked.mp4
```

- For a VP9 WebM, put `-c:v libvpx-vp9` before `-i overlay.webm`. ffmpeg's own VP9 decoder drops the alpha, and the overlay comes out as a solid black box.
- For a PNG sequence, replace `-i overlay.mov` with `-framerate 30 -i frames/frame-%04d.png`.
- Width and height must be even numbers.

Check it before you upload: `ffprobe -v error -show_entries stream=codec_name,width,height -of csv=p=0 overlay-stacked.mp4` prints `h264,1080,3840` for a vertical take. If the file is over 25 MB, raise `-crf` to 23 or shorten the overlay.

## Upload

```bash
curl -sS https://getcutkit.com/api/v1/motion \
  -H "Authorization: Bearer $CUTKIT_API_KEY" \
  -H "Content-Type: video/mp4" \
  --data-binary @overlay-stacked.mp4
```

Send the file itself as the body, with `--data-binary`. A form upload (`curl -F`) gets `403 Cross-site POST form submissions are forbidden` before CutKit reads it.

It answers `{"hash": "<64 hex characters>", "url": "https://getcutkit.com/api/v1/motion/<hash>.mp4"}`. The hash is the file's SHA-256, so uploading the same file again gives the same hash and stores nothing new.

| Error | What to do |
| --- | --- |
| `400 invalid_motion` | The body isn't an MP4, isn't sent as `video/mp4`, or is over 25 MB. The message says which. |
| `401 account_required`, `403 motion_needs_pro` | Stop. Tell the person once what they need. |
| `413 storage_full` | Their CutKit storage is full. Tell them. Overlays nobody used for 7 days clear on their own. |
| `429 motion_limit` | Today's 100 uploads are used. The message says when the next one opens. |

## Place it

`words` is the stretch the overlay shows over, `["I'm Maya, I run the studio"]`. Put a lower third on the name, a counter on the sentence with the number, a title card on the first words of the chapter. `label` is what the layer list shows. Name each op `agent:<purpose>`:

```json
{
  "projectId": "9F1C2E4A-0000-4000-8000-0000000000A1",
  "baseVersion": 5,
  "ops": [
    {
      "op": "add_motion",
      "hash": "3f6c2a9e0d7b41c58e2f9a1b6c4d8e0f2a3b5c7d9e1f3a5b7c9d1e3f5a7b9c1d",
      "label": "Maya Lee, Brew Lab",
      "words": ["I'm Maya"],
      "name": "agent:lower-third-name"
    }
  ]
}
```

`invalid_motion` here means this library never uploaded that hash: upload the file, then use the hash the upload answered.

## Changing an overlay

The hash names the exact pixels, so `update_layer` can move an overlay to other words but can't change what it shows. To change it, make and upload a new file, then remove the old layer by `id` and `add_motion` the new hash, in one batch.

## Rules

- True facts only. A name, role, number or quote you can't point to in the transcript or the person's words stays out.
- One lower third per person, the first time someone says their name. Not every time.
- One overlay on screen at a time. Check the word ranges in `get_project` don't overlap.
- Don't cover the face. Keep name plates and counters in the lower third or a top band, and keep the middle of the frame clear. A full-frame card goes over a pause, a B-roll stretch, or the very start and end.
