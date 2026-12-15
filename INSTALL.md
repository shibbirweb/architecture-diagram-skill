# Installing architecture-diagram-skill

These instructions are written so that any AI coding agent (Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, OpenCode, Aider, or similar) can carry them out when a person says "install this skill" and pastes this repository's link. A person can follow them too.

The skill is the repository itself, in the open Agent Skills format: `SKILL.md` at the root with `name` and `description` frontmatter, and `assets/`, `references/`, `scripts/` and `examples/` beside it. Installing means placing a copy of this folder, named `architecture-diagram-skill`, in a folder your agent loads skills from.

There are two ways to place it, both in step 3: the npx installer `@shibbirweb/architecture-diagram-skill` (the first choice when Node 18 or newer is available) and a manual copy (the fallback). Every other step is the same for both.

## 0. Work out your environment

Before anything else, work out which agent you are and which folders you load skills from. Use the table in step 2. If your agent is not in it, or you are not sure, read your own documentation or ask the person. Do not guess: a skill placed in a folder your agent never reads installs without errors and never loads.

Also check whether the person uses more than one agent in this project (for example `.claude/`, `.cursor/`, `.gemini/` or `.github/copilot-instructions.md` at the repo root). Step 2 covers that case.

While you are at it, note whether you can render an inline visual or widget in the chat. That decides which output mode the skill uses (step 6); you do not need to change anything for it now.

## 1. Ask where it goes

Before copying anything, ask the person one question and wait for the answer:

> Install architecture-diagram-skill for this project only (committed with the repo, so teammates get it too), or for your user account (available in every project on this machine)?

Name the real folders for your agent from the table in step 2 when you ask. Skip the question only when the request already names the scope ("install it globally", "add it to this repo"), or when your agent has a single scope (the Claude desktop app and claude.ai). If you cannot ask, for example in a non-interactive run, use the project scope inside a repository and the user scope otherwise, and say which one you chose in your report.

## 2. Pick the folder

The folder depends on the agent. Use the first folder listed for yours.

| Agent | Project scope | User scope |
|---|---|---|
| Claude Code | `.claude/skills/architecture-diagram-skill/` | `~/.claude/skills/architecture-diagram-skill/` |
| Codex | `.agents/skills/architecture-diagram-skill/` | `~/.agents/skills/architecture-diagram-skill/` |
| Gemini CLI | `.agents/skills/architecture-diagram-skill/` (or `.gemini/skills/`) | `~/.agents/skills/architecture-diagram-skill/` (or `~/.gemini/skills/`) |
| Cursor | `.agents/skills/architecture-diagram-skill/` (or `.cursor/skills/`) | `~/.agents/skills/architecture-diagram-skill/` (or `~/.cursor/skills/`) |
| GitHub Copilot | `.agents/skills/architecture-diagram-skill/` (or `.github/skills/`) | `~/.agents/skills/architecture-diagram-skill/` (or `~/.copilot/skills/`) |
| OpenCode | `.agents/skills/architecture-diagram-skill/` (or `.opencode/skills/`) | `~/.agents/skills/architecture-diagram-skill/` (or `~/.config/opencode/skills/`) |
| Claude desktop app or claude.ai | not applicable | upload the `.skill` file from the latest GitHub release under Settings, Capabilities, Skills |
| Another agent that supports Agent Skills | its documented project skills folder; many read `.agents/skills/` | its documented user skills folder; many read `~/.agents/skills/` |
| An agent with no skills support | clone anywhere, for example `tools/architecture-diagram-skill/`, then add the rule from step 5 to its instructions file (`AGENTS.md`, `.cursor/rules`, `.github/copilot-instructions.md`, `GEMINI.md`, or equivalent) | same, in the user-level instructions file |

`.agents/skills/` is the shared folder most agents read. Claude Code reads only `.claude/skills/`.

**More than one agent in the project.** When the agents include Claude Code and one that does not read `.claude/skills/` (Codex or Gemini CLI), install once in `.agents/skills/architecture-diagram-skill/` and link the Claude Code folder to it, so there is one copy to update:

```bash
mkdir -p .claude/skills
ln -s ../../.agents/skills/architecture-diagram-skill .claude/skills/architecture-diagram-skill
```

The same two commands work for the user scope from your home folder (`~/.claude/skills/architecture-diagram-skill` linked to `~/.agents/skills/architecture-diagram-skill`). Agents that read both folders (Cursor, GitHub Copilot, OpenCode) may then list the skill twice. That is harmless; tell the person if you see it. When every agent in the project reads `.claude/skills/`, a single copy there is enough.

The installed folder must be named `architecture-diagram-skill` (the `name` in the frontmatter). Do not nest it as `architecture-diagram-skill/architecture-diagram-skill/`.

## 3. Install the files

### 3a. With the npx installer (first choice)

Use this route when `node --version` prints v18 or newer, you can run shell commands with network access, and every agent from step 0 is one of the installer's: `claude-code`, `codex`, `cursor`, `github-copilot`, `gemini-cli`, `opencode`. Pass the agents and the scope you worked out in steps 0 and 1:

```bash
npx --yes @shibbirweb/architecture-diagram-skill --agents <agent> --scope <scope> --yes
```

- `<agent>` is one id, or several separated by commas when the person uses more than one agent in the project (for example `claude-code,codex`). The installer applies the step 2 rule itself: one copy in `.agents/skills/architecture-diagram-skill/`, and a link from `.claude/skills/architecture-diagram-skill` when Claude Code is picked with another agent.
- `<scope>` is `project` or `user`. For `project`, run it from the repository root, or add `--dir <project folder>`.
- The first `--yes` is npx's own, so it does not stop to ask about downloading the package; the last one tells the installer to ask nothing. Without a terminal the installer needs both `--agents` and `--scope` and never guesses them.
- Add `--dry-run` first if you want to show the person the folders before anything is written.

The installer prints each folder it wrote. If it reports that `architecture-diagram-skill` is already there with this version, nothing changed and you can go to step 4. If it stops because an existing `architecture-diagram-skill` folder differs, nothing was written: ask the person whether to replace it, and only on a yes run the same command with `--force`.

If npx is missing, fails to download the package, or your agent is not in the list above, use 3b.

### 3b. By copying the folder (fallback)

If `<target>/architecture-diagram-skill` already exists, stop and ask whether to replace it; do not merge two versions.

Replace `<target>` below with the skills folder from step 2, for example `.agents/skills` or `.claude/skills`, and create it first:

```bash
mkdir -p <target>
```

With git available:

```bash
git clone --depth 1 https://github.com/shibbirweb/architecture-diagram-skill <target>/architecture-diagram-skill
rm -rf <target>/architecture-diagram-skill/.git
```

Without git:

```bash
curl -L https://github.com/shibbirweb/architecture-diagram-skill/archive/refs/heads/main.zip -o architecture-diagram-skill.zip
unzip -q architecture-diagram-skill.zip
mv architecture-diagram-skill-main <target>/architecture-diagram-skill
rm architecture-diagram-skill.zip
```

If the person wants to keep the skill updatable, keep the `.git` folder and skip the `rm -rf` line. When the person uses Claude Code together with Codex or Gemini CLI, add the link from step 2 after copying.

## 4. Verify

Run these from the repository root (or wherever `<target>` lives) and report the results. They work the same after 3a and 3b; `<target>` is the folder that holds the real copy (`.agents/skills` when the installer linked Claude Code to it):

```bash
test -f <target>/architecture-diagram-skill/SKILL.md && head -2 <target>/architecture-diagram-skill/SKILL.md
node <target>/architecture-diagram-skill/scripts/validate_diagram.js <target>/architecture-diagram-skill/examples/shop-file.html
```

Expected: the first command prints `---` and `name: architecture-diagram-skill`; the validator prints a line starting with `OK`. Node 18 or newer is required for the validator; the diagrams the skill makes need nothing installed.

If you cannot run shell commands, give the person these commands and ask them to run them and share the output.

Most agents load skills when a session starts. After installing, tell the person to start a new session and confirm `architecture-diagram-skill` appears in the agent's skills list (for example `/skills` in Claude Code). Do not try to hot-load it.

## 5. Hook it up where there is no skills support

Add this rule to the agent's instructions file, with the real path:

```
When asked to draw an architecture diagram, a system or design picture, or a diagram of what a ticket changes, read tools/architecture-diagram-skill/SKILL.md and the reference files it names, and follow them exactly; the templates are in tools/architecture-diagram-skill/assets/ and the validator is tools/architecture-diagram-skill/scripts/validate_diagram.js.
```

## 6. Tell the person how to use it

Once installed, plain requests trigger it:

- "draw the architecture of this repo as a cloud style diagram"
- "make a diagram like this for the checkout service"
- "show what this ticket changes, before and after"
- "diagram our two regions and how they fail over"

The skill lists the parts and links (from the code, the ticket or the person's words), lays them out on a grid, builds the diagram from a template and checks it with the validator before showing it. How it is shown depends on the agent:

- **Widget mode.** When the agent can render an inline visual in the chat, the diagram appears in the conversation, using the host's theme and the Tabler icon font.
- **File mode.** Otherwise the agent saves a self-contained `.html` file (light and dark theme, icons built in, no network needed) and opens it or gives its path.

Either mode can be **interactive**: cases under the diagram that play a flow end to end when clicked. Interactive widgets need a host that runs scripts in rendered visuals; otherwise the agent saves the interactive diagram as a file.

Tell the person which mode their agent supports.

## Updating

Installed with npx: run the step 3a command again with `@shibbirweb/architecture-diagram-skill@latest` and `--force`, so npx does not reuse an older cached version; it replaces the old copy with the newest one. With the `.git` folder kept: `git -C <target>/architecture-diagram-skill pull`. Otherwise repeat step 3b after removing the old folder.

## Uninstalling

Delete `<target>/architecture-diagram-skill`, any link made to it in step 2 or by the installer (`.claude/skills/architecture-diagram-skill`), and any rule added in step 5. Diagram files the skill saved in a project belong to that project; leave them unless the person asks.
