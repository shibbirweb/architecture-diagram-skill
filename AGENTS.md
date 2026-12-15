# AGENTS.md

This repository is an Agent Skill called `architecture-diagram-skill`, in the open Agent Skills format that Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, OpenCode and many other agents load. It draws architecture and outcome diagrams in the cloud diagram style: dashed containers for systems, repos, regions or layers, coloured icon tiles with short labels, dotted labelled arrows routed with L-shaped bends, and a legend that says what each colour means.

The skill works in two output modes:

- **Widget mode**: when the agent can render an inline visual, it writes an HTML fragment (`assets/widget-template.html`) with Tabler outline icons in `foreignObject` tiles and the host's theme variables.
- **File mode**: otherwise it saves a self-contained page (`assets/file-template.html`) with its own light and dark theme and inline SVG icon symbols, so the file works offline.

What to do here:

- Asked to **install this skill** into a project or a machine: follow `INSTALL.md` step by step. It starts by working out which agent you are and asking whether to install for this project or for every project, then runs the npx installer (`npx --yes @shibbirweb/architecture-diagram-skill --agents <agent> --scope <scope> --yes`) when Node 18 or newer is available, or copies the folder otherwise. Report the verification output.
- Asked to **use** the skill (draw an architecture diagram, "a diagram like this", show what a ticket changes): read `SKILL.md` and follow it. Its "Fit this skill to your environment" table says what to do when you lack a capability such as rendering inline visuals or running commands.
- Asked to **change** this repository: follow the rules below.

Nothing in this repository needs to be built or installed to work; the validator, the installer and the tests run on Node 18 or newer with no dependencies.

## What this is

The repo root is the skill itself: `SKILL.md` at the top, with `assets/`, `references/`, `scripts/`, `examples/` and `evals/` beside it, so cloning it into an agent's skills folder (for example `.agents/skills/` or `.claude/skills/`) installs it. Everything here is published under the MIT license and read by people outside any one company, using many different agents.

- `SKILL.md`: the workflow (gather parts, lay out on a grid, build from a template, validate, reply), the capability table and the differences between the two modes.
- `references/layout-and-routing.md`: canvas, tile, label, container and arrow rules with the numbers, and common layout patterns.
- `references/tiles-and-colours.md`: categories, the colour palette, planned tiles, tile and legend markup for both modes.
- `references/icons.md`: the icon table, one row per kind of thing, with the file mode symbol and the Tabler class.
- `references/preflight-checklist.md`: what to check before showing a diagram, marking what the validator covers.
- `references/interactive-mode.md`: interactive mode, where cases under the diagram animate a flow end to end; the markup and how to write cases.
- `assets/file-template.html` and `assets/widget-template.html`: the same small sample in both modes. The file template holds the icon symbols.
- `assets/interactive-runtime.js`: the one script that plays cases, copied unchanged into every interactive diagram. The validator compares each copy with this file.
- `scripts/validate_diagram.js`: checks a diagram file; see Commands.
- `examples/`: a small shop (file and widget mode) and a two-region web app (file mode, 960 wide), all interactive. They must always pass the validator with no warnings.
- `bin/architecture-diagram-skill.js` and `package.json`: the npx installer, published to npm as `@shibbirweb/architecture-diagram-skill`. It shows a checkbox list of agents and a project or user choice, or takes `--agents`, `--scope` and `--yes`, and copies the skill files (`SKILL_FILES` in the script, the same list as `files` in `package.json` minus `bin/`) into the folders those agents read.
- `docs/build-demo-svg.js` and `docs/img/demo.svg`: the looping preview at the top of the README, built from `examples/shop-file.html` with SVG animation (GitHub runs no scripts in a README). Rebuild it with `node docs/build-demo-svg.js` whenever that example or the runtime's look changes; `tests/demo.test.js` fails when it is out of date. Not installed.
- `tests/run-tests.js`, `tests/installer.test.js`, `tests/changelog.test.js`, `tests/budget.test.js` and `tests/demo.test.js`: validator, installer, changelog script, context budget and README preview tests; `evals/evals.json`: example prompts for testing the skill. These stay in the repository and are not installed.
- `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `.github/ISSUE_TEMPLATE/` (bug, feature, new icon; blank issues off, questions go to Discussions), `.github/pull_request_template.md` (plain bullet points, no checkboxes) and `.github/dependabot.yml` (weekly GitHub Actions updates): the community files. Keep the commands in `CONTRIBUTING.md` and the pull request template in step with the Commands section below.
- `CHANGELOG.md`: one section per version with Features and Fixes; `.github/scripts/changelog-section.js` prints a version's section (the GitHub release description) and checks the format.

## Rules

- Keep the skill generic. No company names, product names, internal hostnames, ticket ids, people, repository names, database names, customer data, or code quoted from private repositories anywhere in this repo. Examples use made-up systems (the shop, the two-region web app). Generic cloud words (load balancer, object storage) are fine; vendor service names are not.
- Keep the skill agent agnostic. `SKILL.md` and the references name capabilities (render an inline visual, run a command, read the code, ask a question), never one agent's tool names, and every capability has a fallback in its "Fit this skill to your environment" table. A specific agent or tool may appear only as an example.
- Keep both modes working. A change to tiles, colours, the legend, connectors or text must land in both templates, the examples, `references/tiles-and-colours.md` and the validator in the same change.
- `assets/interactive-runtime.js` must stay scenario independent and work unchanged in both modes: it reads only the cases JSON, ids and `data-*` attributes, and injects its own CSS (12px and 14px text only). No comments in it, because widget hosts ask for none. After changing it, copy it into every interactive example (they must match byte for byte, the validator checks) and play each case in a browser, with reduced motion on and off.
- Never use the em-dash character in any file. Use a comma, colon or period.
- The icon list must agree in three places: the table in `references/icons.md`, `TABLER_ICONS` in `scripts/validate_diagram.js` and the `<symbol>` elements in `assets/file-template.html` (and so in the file mode examples). `tests/budget.test.js` checks it. Check a new Tabler name exists in the current Tabler Icons webfont before adding it, and draw its file mode symbol on the 24x24 grid with a 2px round stroke.
- `scripts/validate_diagram.js` must keep printing `OK` with no warnings on the templates and examples, and failing on every broken copy in `tests/run-tests.js`. Add a check there, with a test, whenever a real diagram shipped with a defect the script could have caught.
- After editing a template or an example, open it in a browser and look at it in light and dark themes.
- Keep the context budget, checked by `tests/budget.test.js`: `description` at most 300 characters, `SKILL.md` at most 80 lines and about 1,200 tokens, each `references/*.md` at most 200 lines and named in `SKILL.md`'s table. Hosts load the description into every session of every agent before the skill is ever called, so it carries only what triggers the skill. `SKILL.md` loads when the skill is called and stays a router; detail belongs in the reference for its step, which an agent opens only at that step. Never move rules from a reference back into `SKILL.md`.
- Keep the frontmatter valid for the Agent Skills specification (`name` matching the folder name). Explain the why behind each instruction rather than adding capitalized MUSTs.
- JavaScript: semicolons, trailing commas in multi-line literals, `if` blocks always with braces, Node 18 or newer, no external dependencies.
- `INSTALL.md` is written for an AI agent to execute from a pasted link. When the layout, folder name, verification commands or the skills folders an agent reads change, update it, `README.md` and `llms.txt` in the same change.
- `bin/architecture-diagram-skill.js` uses Node built-ins only and must keep running on Node 18. Its agent table must match `INSTALL.md` step 2: change both, the `README.md` Install section and `tests/installer.test.js` in the same change. Write only inside the folders the person picked, and never write anything before every target has passed its check.
- A file or folder added to the installed skill goes into `SKILL_FILES` in `bin/architecture-diagram-skill.js` and `files` in `package.json` together; the installer tests check that the two lists agree.
- Every user-visible change (skill instructions, templates, validator, installer) adds a `- ` line under `### Features` or `### Fixes` in `CHANGELOG.md`, in `## [Unreleased]` until a version is chosen. Tests, CI and wording fixes in this file need none.
- `CLAUDE.md` only imports this file, so Claude Code reads the same rules. Put rules here, not there.

## Commands

```bash
node tests/run-tests.js                                   # validator on the templates, examples and broken copies
node tests/installer.test.js                              # npx installer in temp folders
node tests/changelog.test.js                              # changelog script, and CHANGELOG.md
node tests/budget.test.js                                 # description, SKILL.md and reference sizes, icon lists
node tests/demo.test.js                                   # README preview matches the shop example
node docs/build-demo-svg.js                               # rebuilds docs/img/demo.svg
node .github/scripts/changelog-section.js --check         # CHANGELOG.md has a section for the package.json version
node scripts/validate_diagram.js assets/*.html examples/*.html   # must print OK for each
node scripts/validate_diagram.js <diagram.html>           # checks any diagram
```

## Releasing

A release is started on purpose, never by a push: pushes and merges to `main` publish nothing. Never run `npm publish` or create release tags by hand.

1. In a pull request, set the new version in `package.json` `version` (semantic versioning) and rename `## [Unreleased]` in `CHANGELOG.md` to `## [X.Y.Z] - YYYY-MM-DD` with the same version (or add that section), with its `### Features` and `### Fixes` lines. CI fails the pull request when the version has no section or the section is empty.
2. Merge the pull request into `main`.
3. In the Actions tab, open the `release` workflow and click Run workflow on `main` (tick pre-release to publish under the npm dist-tag `next` instead of `latest`).
4. `.github/workflows/release.yml` reads the version from `package.json`, stops when the commit is not on `main` or tag `vX.Y.Z` already exists on another commit, runs the tests, the validator, the em-dash check and the changelog check, publishes `@shibbirweb/architecture-diagram-skill` to npm with provenance, then creates tag `vX.Y.Z` and the GitHub release. Its notes are always the version's section of `CHANGELOG.md`, so release notes are written there and nowhere else.

Publishing a GitHub release by hand (tag `vX.Y.Z` on `main`) also runs the workflow: same checks, publish, and the notes replaced from `CHANGELOG.md`.

npm sign-in: the package has a trusted publisher on npmjs.com (GitHub Actions, repository `shibbirweb/architecture-diagram-skill`, workflow file `release.yml`), so npm publishes through OIDC with no secret. The workflow file name must stay `release.yml` for that. Without a trusted publisher it would fall back to an `NPM_TOKEN` repository secret.

When a release run fails part way, fix the cause and use "Re-run jobs", or click Run workflow again. It is safe to repeat: npm publish is skipped when that version is already on npm, and an existing release only gets its notes refreshed. If the fix needs a new commit, release a new patch version instead of moving the tag. A `.skill` file (a zip of the installed files) can be attached to the GitHub release by hand for people who install through the Claude desktop app or claude.ai.
