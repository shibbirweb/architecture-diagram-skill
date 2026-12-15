# Security policy

## Supported versions

Only the latest published version of `@shibbirweb/architecture-diagram-skill` receives fixes. Update with `npx @shibbirweb/architecture-diagram-skill@latest --force` (see [INSTALL.md](INSTALL.md)).

## What is in scope

- The npx installer (`bin/architecture-diagram-skill.js`), which writes files on your machine: for example writing outside the folders you picked, following a link it should not, or replacing a folder without `--force`.
- The validator (`scripts/validate_diagram.js`) reading a crafted diagram file.
- The interactive runtime (`assets/interactive-runtime.js`) and the templates, which run in a browser or a chat widget: for example a way for case data to inject markup or script.
- The release workflow and anything that could let someone publish a package version that is not from this repository.

Diagrams an agent draws with the skill hold whatever the agent puts in them; reviewing that content is up to the person who asked for it.

## Reporting a vulnerability

Please do not open a public issue for a security problem.

Report it privately through GitHub: on the repository's **Security** tab, choose **Report a vulnerability**. Include what you found, how to reproduce it, the version and your operating system and Node version.

You will get an answer within a week. Once a fix is ready it is released as a new version, and the advisory is published with credit to you unless you prefer otherwise.
