# architecture-diagram-skill

[![npm version](https://img.shields.io/npm/v/%40shibbirweb%2Farchitecture-diagram-skill?logo=npm&label=npm)](https://www.npmjs.com/package/@shibbirweb/architecture-diagram-skill)
[![npm downloads per month](https://img.shields.io/npm/dm/%40shibbirweb%2Farchitecture-diagram-skill?logo=npm)](https://www.npmjs.com/package/@shibbirweb/architecture-diagram-skill)
[![npm downloads in the last 18 months](https://img.shields.io/npm/d18m/%40shibbirweb%2Farchitecture-diagram-skill?logo=npm&label=downloads%20(18%20months))](https://npm-stat.com/charts.html?package=%40shibbirweb%2Farchitecture-diagram-skill)
[![npm unpacked size](https://img.shields.io/npm/unpacked-size/%40shibbirweb%2Farchitecture-diagram-skill)](https://packagephobia.com/result?p=%40shibbirweb%2Farchitecture-diagram-skill)
[![Zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)](https://github.com/shibbirweb/architecture-diagram-skill/blob/main/package.json)
[![Published to npm with provenance](https://img.shields.io/badge/npm-provenance-blue?logo=npm)](https://docs.npmjs.com/generating-provenance-statements)
[![Node.js version required](https://img.shields.io/node/v/%40shibbirweb%2Farchitecture-diagram-skill?logo=nodedotjs)](https://github.com/shibbirweb/architecture-diagram-skill/blob/main/package.json)

[![CI workflow status](https://img.shields.io/github/actions/workflow/status/shibbirweb/architecture-diagram-skill/ci.yml?branch=main&logo=githubactions&label=CI)](https://github.com/shibbirweb/architecture-diagram-skill/actions/workflows/ci.yml)
[![Release workflow status](https://img.shields.io/github/actions/workflow/status/shibbirweb/architecture-diagram-skill/release.yml?branch=main&logo=githubactions&label=release)](https://github.com/shibbirweb/architecture-diagram-skill/actions/workflows/release.yml)
[![Latest GitHub release](https://img.shields.io/github/v/release/shibbirweb/architecture-diagram-skill?logo=github)](https://github.com/shibbirweb/architecture-diagram-skill/releases/latest)
[![License](https://img.shields.io/github/license/shibbirweb/architecture-diagram-skill)](https://github.com/shibbirweb/architecture-diagram-skill/blob/main/LICENSE)
[![Last commit](https://img.shields.io/github/last-commit/shibbirweb/architecture-diagram-skill/main)](https://github.com/shibbirweb/architecture-diagram-skill/commits/main)
[![GitHub stars](https://img.shields.io/github/stars/shibbirweb/architecture-diagram-skill?logo=github)](https://github.com/shibbirweb/architecture-diagram-skill/stargazers)
[![Open issues](https://img.shields.io/github/issues/shibbirweb/architecture-diagram-skill)](https://github.com/shibbirweb/architecture-diagram-skill/issues)
[![GitHub Discussions](https://img.shields.io/github/discussions/shibbirweb/architecture-diagram-skill?logo=github)](https://github.com/shibbirweb/architecture-diagram-skill/discussions)
[![Pull requests welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)](https://github.com/shibbirweb/architecture-diagram-skill/blob/main/CONTRIBUTING.md)

[![Agent Skills format](https://img.shields.io/badge/Agent%20Skills-format-blueviolet)](https://agentskills.io/)
[![Works with Claude Code](https://img.shields.io/badge/Claude%20Code-supported-blue)](https://github.com/shibbirweb/architecture-diagram-skill/blob/main/INSTALL.md#2-pick-the-folder)
[![Works with Codex](https://img.shields.io/badge/Codex-supported-blue)](https://github.com/shibbirweb/architecture-diagram-skill/blob/main/INSTALL.md#2-pick-the-folder)
[![Works with Cursor](https://img.shields.io/badge/Cursor-supported-blue)](https://github.com/shibbirweb/architecture-diagram-skill/blob/main/INSTALL.md#2-pick-the-folder)
[![Works with GitHub Copilot](https://img.shields.io/badge/GitHub%20Copilot-supported-blue)](https://github.com/shibbirweb/architecture-diagram-skill/blob/main/INSTALL.md#2-pick-the-folder)
[![Works with Gemini CLI](https://img.shields.io/badge/Gemini%20CLI-supported-blue)](https://github.com/shibbirweb/architecture-diagram-skill/blob/main/INSTALL.md#2-pick-the-folder)
[![Works with OpenCode](https://img.shields.io/badge/OpenCode-supported-blue)](https://github.com/shibbirweb/architecture-diagram-skill/blob/main/INSTALL.md#2-pick-the-folder)
[![Output: widget or HTML file](https://img.shields.io/badge/output-widget%20or%20HTML%20file-1D9E75)](https://github.com/shibbirweb/architecture-diagram-skill#two-output-modes)
[![Interactive mode](https://img.shields.io/badge/interactive-cases%20that%20animate-7F77DD)](https://github.com/shibbirweb/architecture-diagram-skill#interactive-mode)

An Agent Skill for any AI coding agent (Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, OpenCode and others) that draws architecture and outcome diagrams in the style cloud providers use: dashed containers for systems, repos, regions or layers, small coloured icon tiles with short labels, dotted arrows with short labels routed with L-shaped bends, and a legend that says what each colour means.

Ask for "a diagram like this" for a repo, a service, a ticket's outcome or a design, and the agent lists the parts and links, lays them out on a grid, checks every arrow against every icon and label, and shows the result.

![The shop example playing its three cases: an order placed end to end, a declined payment that stops in red, and a planned search index](docs/img/demo.svg)

This is [`examples/shop-file.html`](examples/shop-file.html) in interactive mode. GitHub does not run scripts in a README, so this preview plays the three cases on a loop by itself; open the example in a browser to click the cases and step through them with Back and Next.

## What you get

- **Containers** as dashed boxes with the title in a corner, one per system, repo, region, layer, or "today" and "after the change".
- **Tiles**: 40x40 rounded squares in 2 to 5 colours by role (screens, services, data stores, queues, people and outside services), each with an outline icon and a label under or beside it. Planned or optional pieces are dashed.
- **Arrows**: dotted, straight runs with L-shaped bends, leaving a tile from a side its label does not block, with one or two word labels in clear space.
- **A legend** row under the diagram, one swatch per colour.
- **Light and dark** themes.
- **Optional interactive mode**: a row of cases under the diagram ("Shopper places an order", "Payment declined"). Click one and the diagram dims and plays it end to end: a dot travels along each arrow, tiles light up as they are reached, and a caption says what happens at each step. Back, Play or Pause, Next and the arrow keys step through it; an error step turns red and ends the case.

The examples in [`examples/`](examples/) show a small shop (a storefront, an orders API, a queue and worker, a database, a planned search index, payment and email providers) and a web app in two regions behind DNS failover with shared services. Both are interactive: open the `-file.html` ones in a browser and click a case.

## Small until it is called

Before the skill is called, an agent loads only its description: under 300 characters, about 75 tokens, in every session. Calling it loads `SKILL.md`, a router of about 60 lines (about 1,000 tokens) that sends each step to one reference, opened only when the agent reaches that step: layout and routing, tiles and colours, icons, interactive mode (only when cases are asked for) or the pre-flight checklist (only without a shell). `tests/budget.test.js` keeps these limits.

## Two output modes

| | Widget mode | File mode |
|---|---|---|
| When | the agent can render an inline visual in the chat | anything else |
| Output | an HTML fragment rendered in the conversation | a self-contained `.html` file, saved and opened |
| Icons | Tabler outline webfont (`<i class="ti ti-server">`) in `foreignObject` tiles | inline SVG symbols built into the template, no network needed |
| Theme | the host's CSS variables | the template's own, following the system light or dark setting |
| Width | 680 | 680, or 960 for wide diagrams |

Both templates mark up the same sample, so `diff`ing them shows every difference.

## Interactive mode

Any diagram, in either mode, can become interactive by adding data only: an id on every tile and arrow, `data-from` and `data-to` on each arrow, a JSON list of cases (each a title and a list of steps, one arrow and one caption per step, the last step optionally an error), and the shared runtime [`assets/interactive-runtime.js`](assets/interactive-runtime.js) copied unchanged. The agent never writes animation code. [`references/interactive-mode.md`](references/interactive-mode.md) has the markup and how to write good cases; the validator checks every case runs along the drawn arrows without jumping.

## The validator

```bash
node scripts/validate_diagram.js diagram.html
```

It reads the diagram geometry and checks what makes these diagrams look broken:

- every arrow is a dotted `<path>` with `fill="none"` and an arrow head, made of horizontal and vertical segments only, starting and ending at a tile or container edge
- no arrow passes through a tile, a tile label, an arrow label or a container title
- no labels or tiles overlap, and nothing sits across a dashed container border
- every container has a title; the viewBox is 680 or 960 wide and fits the drawing
- 2 to 5 tile categories, one colour each, and a legend that lists exactly those, with matching swatches
- text is 12px or 14px, weights 400 or 500, one `<text>` per line; Title Case labels warn
- no em-dash character anywhere
- for an interactive diagram: valid cases, each step on a real arrow and starting where the case already went, errors only last, ids that resolve, and the runtime unchanged

Label widths are estimated from character counts, so the skill still asks the agent to look at the result once. Node 18 or newer, no dependencies.

## Install

The skill follows the open [Agent Skills](https://agentskills.io/) format, so it installs the same way in every agent that supports it. The installed folder must be named `architecture-diagram-skill`.

### With npx (recommended)

With Node 18 or newer, run this in your project folder:

```bash
npx @shibbirweb/architecture-diagram-skill
```

The installer asks which agents should get the skill (Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, OpenCode) and whether to install for this project or your user account, shows the folders it will write and asks `Install?`. Codex, Cursor, GitHub Copilot, Gemini CLI and OpenCode share one copy in `.agents/skills/architecture-diagram-skill/`. Claude Code reads only `.claude/skills/`, so it gets its own copy when it is the only agent picked, and a link to the `.agents` copy otherwise.

To install without questions:

```bash
npx @shibbirweb/architecture-diagram-skill --agents codex,claude-code --scope project --yes
```

| Flag | What it does |
|---|---|
| `--agents <list>` | comma-separated ids: `claude-code`, `codex`, `cursor`, `github-copilot`, `gemini-cli`, `opencode`, or `all` |
| `--scope <scope>` | `project` (the folder from `--dir`) or `user` (your home folder) |
| `--dir <folder>` | project folder for `--scope project` (default: the current folder) |
| `--yes`, `-y` | ask nothing; needs `--agents` and `--scope` |
| `--dry-run` | print what would be written and write nothing |
| `--force` | replace an existing install that differs from this version |
| `--help`, `--version` | usage and version |

### Let your AI agent install it

Paste this into your agent:

```
Install the skill from https://github.com/shibbirweb/architecture-diagram-skill by following its INSTALL.md, then verify it.
```

[INSTALL.md](INSTALL.md) has the full steps and the folder for each agent.

### Install by hand

```bash
git clone https://github.com/shibbirweb/architecture-diagram-skill .agents/skills/architecture-diagram-skill   # most agents
git clone https://github.com/shibbirweb/architecture-diagram-skill .claude/skills/architecture-diagram-skill   # Claude Code
```

Use `~/.agents/skills/` or `~/.claude/skills/` instead to install for every project. Most agents pick the skill up on the next session.

### Quick start

- "draw the architecture of this repo as a cloud style diagram"
- "make a diagram like this for the checkout service"
- "show what this ticket changes, before and after"

## Files

```
architecture-diagram-skill/
├── SKILL.md                             the workflow, the capability table, the two modes
├── references/layout-and-routing.md     grid, labels, containers, arrow routing, patterns
├── references/tiles-and-colours.md      categories, palette, planned tiles, legend markup
├── references/icons.md                  31 icons: file mode symbol and Tabler class
├── references/preflight-checklist.md    what to check before showing a diagram
├── references/interactive-mode.md       cases that animate a flow end to end
├── assets/file-template.html            file mode page with icon symbols and a small sample
├── assets/widget-template.html          widget mode fragment with the same sample
├── assets/interactive-runtime.js        the shared script that plays cases
├── examples/                            interactive shop (both modes), two-region web app (file mode)
├── docs/img/demo.svg                    the looping preview above, built by docs/build-demo-svg.js
├── scripts/validate_diagram.js          checks a diagram file
├── bin/architecture-diagram-skill.js    the npx installer
├── package.json                         the npm package @shibbirweb/architecture-diagram-skill
├── tests/                               validator, installer, changelog, budget and demo tests
├── CHANGELOG.md                         Features and Fixes for every version
└── evals/evals.json                     example prompts and expectations
```

An install holds `SKILL.md`, `assets/`, `references/`, `scripts/`, `examples/`, `LICENSE` and `README.md`.

What changed in each version is in [CHANGELOG.md](CHANGELOG.md). Rules for changing this repository, for people and agents alike, are in [AGENTS.md](AGENTS.md).

## Contributing

Issues, ideas and pull requests are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md) for how to make and check a change, and [Discussions](https://github.com/shibbirweb/architecture-diagram-skill/discussions) for questions. Report security problems privately as described in [SECURITY.md](SECURITY.md). Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Credits

Widget mode uses the [Tabler Icons](https://tabler.io/icons) outline webfont (MIT), which the widget host loads. The file mode icons are simple drawings made for this skill in the same outline style.

## License

MIT, copyright MD. Shibbir Ahmed. See `LICENSE`.
