---
name: architecture-diagram-skill
description: Draw cloud style architecture diagrams (dashed containers, icon tiles, dotted labelled arrows, a legend) inline or as an HTML file, optionally with clickable cases that animate a flow. Use for "a diagram like this", "draw the architecture", "show what this ticket changes" or "show how this runs".
license: MIT
compatibility: Works with any agent that supports Agent Skills. Node 18 or newer to validate a diagram.
---

# Architecture diagram skill

Dashed boxes for places (a system, repo, region or layer), coloured icon tiles for things,
dotted arrows for calls and data, and a legend for the colours. The work is in the layout:
one arrow through a label or icon makes the picture read as broken, so place on a grid and
check every arrow before showing anything.

## Read only what the step needs

Each file below is complete for its step. Open it when you reach that step, not before.

| Step | Read |
|---|---|
| Categories, colours, tile and legend markup for each mode | `references/tiles-and-colours.md` |
| Icons | `references/icons.md` |
| Placing tiles, labels, containers and routing arrows | `references/layout-and-routing.md` |
| Clickable cases, only when asked for a flow or animation | `references/interactive-mode.md` |
| Checking by hand when you cannot run the validator | `references/preflight-checklist.md` |

Start from the template for your mode only: `assets/widget-template.html` or
`assets/file-template.html`. Open `examples/` only when stuck.

## Fit this skill to your environment

| The skill needs | When you have it | When you do not |
|---|---|---|
| An inline visual renderer | Widget mode; follow the host's widget rules where stricter. | File mode: save a `.html` file and open it or give its path. |
| Reading the code, ticket or design | Every tile and arrow comes from something real. | Ask for the parts and links, or say you drew from the description. |
| Shell and Node 18 or newer | Run the validator until it prints `OK`. | Walk the pre-flight checklist and say it was not validated. |
| Scripts in rendered visuals (interactive only) | Render the interactive diagram inline. | Save it as a file; widgets without scripts show it static. |
| Asking a question | Ask one when two readings give different diagrams. | Take the likelier reading and say so. |

`<skill dir>` is the folder holding this file. In widget mode save the fragment to a scratch
file first so the validator can read it, then render the same text.

## Steps

1. **Gather.** Places (containers, nesting at most two levels), things (tiles) and links
   (who calls whom, what data moves, what is new), from the code or ticket. Never invent a
   component; mark assumptions. About 14 tiles and 12 arrows fit; more becomes an overview plus
   one diagram per part. Pick 2 to 5 categories by role, one colour each, and an icon per tile.
2. **Lay out.** viewBox width 680 (960 for wide file mode diagrams). 40x40 tiles on a grid,
   labels under tiles or beside them where an arrow must leave from below, container titles in
   a corner no arrow crosses, dotted arrows of straight segments with L-shaped bends. Text is
   12px or 14px, sentence case, never the em-dash character. Write a coordinate table first.
3. **Build** from the template: replace the sample between `</defs>` and `</svg>`, the title,
   description and legend. Keep the arrow marker and, in file mode, the icon symbols you use.
4. **Interactive (optional).** Add ids, `data-from` and `data-to`, the cases as JSON and
   `assets/interactive-runtime.js` unchanged.
5. **Check.** `node <skill dir>/scripts/validate_diagram.js <diagram.html>` until `OK`, then
   look at it once: label widths are estimates.
6. **Reply** in two to four sentences: what it shows, what is assumed or planned, what is not
   verified, which cases to click. Do not repeat the diagram in prose. Give the path in file
   mode. Offer a follow-up only when it is real.
