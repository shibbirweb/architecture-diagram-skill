---
name: architecture-diagram-skill
description: Draw an architecture or outcome diagram in the cloud diagram style: dashed containers per system, repo, region or layer, coloured icon tiles, dotted labelled arrows with L-shaped bends, and a colour legend. Inline widget when the agent can render one, otherwise a self-contained HTML file; optionally interactive, where clicking a case animates the flow end to end. Use for "a diagram like this", "draw the architecture", "show what this ticket changes" or "show how this process runs".
license: MIT
compatibility: Works with any agent that supports Agent Skills. Node 18 or newer to validate a diagram.
---

# Architecture diagram skill

A good architecture diagram answers "what talks to what, and where does it live" in one glance.
The style here is the one cloud providers use: dashed boxes for places (a system, a repo, a
region, a layer), small coloured icon tiles for things, dotted arrows for calls and data, and a
legend that says what each colour means. It looks simple, and the work is in the layout: one
arrow drawn through a label or an icon makes the whole picture read as broken. So the skill is
mostly about placing things on a grid and checking every arrow before showing anything.

## Fit this skill to your environment

This skill names capabilities, never one agent's tools. Check once what you have.

| The skill needs | When you have it | When you do not |
|---|---|---|
| An inline visual or widget renderer | Widget mode: start from `assets/widget-template.html`, render it inline. Follow the host's own widget rules where they are stricter. | File mode: start from `assets/file-template.html`, save a `.html` file, open it or give its path. |
| Reading the code, ticket or design | Read them; every tile and arrow comes from something real. | Ask for the parts and links, or draw from the person's description and say so. |
| Shell commands and Node 18 or newer | Run `node <skill dir>/scripts/validate_diagram.js <file>` until it prints `OK`. | Walk `references/preflight-checklist.md` by hand and say the diagram was not validated. |
| Scripts running in what you render (interactive mode only) | Render the interactive diagram inline. | Save the interactive diagram as a file and open it; widgets that drop scripts show it static. |
| Asking a question and waiting | Ask one short question when two readings would give different diagrams. | Take the likelier reading and state it in one line under the diagram. |

`<skill dir>` is the folder holding this `SKILL.md`. In widget mode, save the fragment to a
scratch file first so the validator can read it, then render the same text.

## 1. Gather the parts

- List the **places** (containers): systems, repos, services, regions, layers, or "today" and
  "after" for a ticket outcome. One container per place; nest at most two levels.
- List the **things** (tiles) in each place and the **links** between them: who calls whom,
  what data moves, what is new. Read the code or ticket for these; never invent a component.
  Mark anything assumed.
- Count. Up to about 14 tiles and 12 arrows fit one diagram. More than that: draw an overview
  with containers and a few tiles, then one diagram per part.
- Pick **2 to 5 tile categories** by role (screens, services, data stores, queues, people and
  outside services, and so on), one colour each. A planned or optional piece is a dashed tile
  in its category colour, with a "Planned" legend item. See `references/tiles-and-colours.md`.
- Pick an **icon** per tile from `references/icons.md`. Same kind of thing, same icon.

## 2. Lay it out on a grid

Read `references/layout-and-routing.md` before placing anything. In short:

- viewBox width 680 (widget and file mode) or 960 (file mode, wide diagrams only); height is
  the lowest element plus 40.
- Tiles are 40x40 on a grid; a label sits 14px under the tile, or beside it where an arrow
  must leave from below.
- Containers are dashed rects with the title in a corner that no arrow crosses.
- Arrows are dotted paths made of horizontal and vertical segments only. They leave a tile
  from a side the label does not block, and stop 3px short of the target edge.
- Text is 12px (`ts`: labels, arrow labels) or 14px (`th`: container titles). Sentence case.
  Never the em-dash character.

Write coordinates down in a small table (tile, x, y, label position) before the markup. It is
faster than fixing a drawn diagram.

## 3. Build from the template

Copy the template for your mode and replace the sample between `</defs>` and `</svg>`, the
title and description, and the legend. Keep the arrow marker. In file mode keep the icon
`<symbol>` elements you use (deleting the others is optional). The templates mark up the same
sample, so comparing them shows every difference between the two modes:

| Part | Widget mode | File mode |
|---|---|---|
| Tile | `<foreignObject class="tile" data-cat>` holding a 40x40 div with `<i class="ti ti-...">` | `<g class="tile c-<colour>" data-cat>` with a `<rect>` and `<use href="#i-...">` |
| Colour | `#hex` in the div style, same `#hex` on the legend swatch | `c-<colour>` class on the tile and on the legend swatch |
| Theme | host CSS variables and `t`, `ts`, `th` classes | the template's own variables, light and dark |

`examples/` has a small shop (both modes) and a two-region web app (file mode, 960 wide), both
interactive.

## 3b. Interactive mode (optional)

When the person wants to see how a process runs end to end (or asks for clicks or animation),
add **cases** to the finished static diagram: "Shopper places an order", "Payment declined".
Clicking a case dims the diagram and plays it step by step, a dot travelling along each arrow
with a caption per step, and Back, Play or Pause and Next to step through. A step can be an
error that turns red and ends the case. It works in both modes.

You add data only: ids, `data-from` and `data-to` on each arrow, a JSON list of cases, and
`assets/interactive-runtime.js` copied unchanged. Read `references/interactive-mode.md` for
the markup and how to write cases.

## 4. Check, then show

Run the validator and fix until it prints `OK`:

```bash
node <skill dir>/scripts/validate_diagram.js <diagram.html>
```

It checks the viewBox width, one `<svg>` with `role="img"`, `<title>` and `<desc>`,
`fill="none"` and a dotted stroke and arrow head on every connector, straight segments only,
connector ends near a tile or container, no arrow through a tile or label, no overlapping
labels or tiles, no label or tile across a dashed border, a title in every container, 2 to 5
categories with one colour each and a legend that matches, 12px and 14px text only, and no
em-dash. For an interactive diagram it also checks every case against the arrows and that the
runtime is the unchanged copy. The label widths are estimates, so also look at the result once and walk
`references/preflight-checklist.md` for what a script cannot judge.

## 5. Reply

Two to four short sentences under the diagram: what it shows, which parts are assumed or
planned, anything you could not verify, and for an interactive diagram which cases to click. Do not repeat the diagram in prose. In file mode,
give the file path. Offer one follow-up only when it is real (a detail diagram of one part,
or a before and after pair for a ticket).
