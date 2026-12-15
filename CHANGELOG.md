# Changelog

Every user-visible change to architecture-diagram-skill and its installer is recorded here.

Format, checked by `.github/scripts/changelog-section.js --check`:

- One `## [X.Y.Z] - YYYY-MM-DD` section per released version, newest first. The version matches `package.json` `version`.
- Inside a section, `### Features` and `### Fixes` with one `- ` line per change. Leave out a subsection that would be empty.
- Changes merged before their version is chosen go under `## [Unreleased]` at the top. To release, rename it to the new version and date, and set the same version in `package.json`.

The release workflow uses the body of the version's section, without its `##` heading, as the GitHub release notes, so release notes are written here and nowhere else.

## [0.1.2] - 2026-12-15

### Fixes

- `README.md`: npm, GitHub and agent badges, so the npm package page shows the same README as GitHub.
- The release workflow runs on `actions/checkout` and `actions/setup-node` v7.

## [0.1.1] - 2026-12-15

### Fixes

- Smaller context cost: the description is under 300 characters (about 75 tokens, loaded into every session before the skill is called), and `SKILL.md` is a 60 line router (about 1,000 tokens, from about 1,800) that opens each reference only at the step that needs it. `tests/budget.test.js` enforces the limits.
- Releases start on purpose, never on a push: Run workflow on the `release` workflow checks everything, publishes to npm through trusted publishing (provenance, no stored token), then creates the tag and the GitHub release with notes from this changelog. A release published by hand on GitHub does the same. A pre-release publishes under the npm dist-tag `next`.

## [0.1.0] - 2026-12-14

### Features

- `SKILL.md`: draw an architecture or outcome diagram in the cloud diagram style, with dashed containers for systems, repos, regions or layers, coloured 40x40 icon tiles with short labels, dotted arrows with L-shaped bends and short labels, and a legend for the tile colours.
- Two output modes: an inline visual widget when the agent can render one (Tabler outline icons in `foreignObject` tiles, host theme), otherwise a self-contained HTML file with its own light and dark theme and inline SVG icons that work offline.
- References for layout and arrow routing (grid, label placement, container titles, corridors, patterns such as mirrored regions and before and after), tile categories and colours, 31 icons with their file mode symbol and Tabler class, and a pre-flight checklist.
- Interactive mode, in both output modes: a list of cases under the diagram; clicking one dims the diagram and plays the flow end to end, a dot travelling along each arrow, tiles lighting up and a caption per step, with Back, Play or Pause, Next, Show all and arrow keys. A step can be an error that turns red and ends the case. All behaviour lives in `assets/interactive-runtime.js`; a diagram adds ids, `data-from` and `data-to` on arrows, and the cases as JSON (`references/interactive-mode.md`).
- `assets/file-template.html` and `assets/widget-template.html`: the same small sample in both modes, with the ids interactive mode needs.
- `examples/`: a small shop in both modes and a two-region web app at 960 wide, all interactive.
- `scripts/validate_diagram.js`: checks the viewBox width, accessibility tags, dotted connectors with `fill="none"` and arrow heads, straight segments only, connector ends near a tile or container, no arrow through a tile or label, no overlapping labels or tiles, nothing across a dashed border, a title in every container, 2 to 5 categories with one colour each and a matching legend, 12px and 14px text only, and no em-dash; for interactive diagrams also valid cases that run along the drawn arrows without jumping, errors only as the last step, resolving ids and an unchanged runtime. Node 18 or newer, no dependencies.
- `README.md`: a looping animated preview (`docs/img/demo.svg`) of the shop example playing its three cases, built by `docs/build-demo-svg.js` with SVG animation because GitHub runs no scripts in a README.
- npx installer `@shibbirweb/architecture-diagram-skill`: pick one or more agents (Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, OpenCode) and project or user scope, or pass `--agents`, `--scope` and `--yes`. `--dry-run` and `--force` are supported, and nothing is written until every target passes its check.
