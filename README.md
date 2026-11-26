# CutKit skills

Agent skills and the MCP server for [CutKit](https://getcutkit.com), the iPhone teleprompter that records your take and edits it on the phone.

| Skill | What it does |
| --- | --- |
| `cutkit` | Read, write and edit the scripts in your CutKit library. |
| `cutkit-script-check` | Write short video scripts that pass CutKit's script check. |
| `cutkit-edit` | Edit a recorded take through its transcript, then read it back and report each change. |
| `cutkit-motion` | Add lower thirds, title cards, counters and other motion graphics to a take. |
| `cutkit-short` | Cut a long take into a 30 to 60 second short with a title and a lower third. |

## Install

Claude Code, with the MCP server:

```bash
claude plugin marketplace add heyramzi/cutkit-skills
claude plugin install cutkit@cutkit
```

Then run `/mcp` and sign in to CutKit.

Any agent that reads skill folders:

```bash
npx skills add heyramzi/cutkit-skills
```

Or paste https://getcutkit.com/skills.md to your agent.

Editing takes needs CutKit Pro or the 7 day trial. Scripts are free. Docs: https://getcutkit.com/docs/api

## Where the skills come from

getcutkit.com is the source. `scripts/sync.mjs` copies every file https://getcutkit.com/skills.md links to, and a GitHub Action runs it every hour, so a change shows here within an hour of the site's deploy. Don't edit `skills/` here: the next copy overwrites it.
