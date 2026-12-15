# Contributing

Thanks for helping make architecture-diagram-skill better. Bug reports, new icons, better layout rules, clearer wording and new examples are all welcome.

## Before you start

- Read [AGENTS.md](AGENTS.md). It has every rule for changing this repository, for people and AI agents alike: keep the skill generic and agent agnostic, keep both output modes and interactive mode working, keep the three icon lists in sync, no em-dash characters, and the context budget.
- For anything larger than a small fix, open an issue or a discussion first so we can agree on the approach.
- Nothing needs to be installed: the validator, the installer and the tests run on Node 18 or newer with no dependencies.

## Making a change

1. Fork the repository and create a branch from `main`.
2. Make the change. Edit the templates and examples together when tiles, colours, connectors, labels or the legend change; copy `assets/interactive-runtime.js` unchanged into every interactive example when you change it.
3. Run the checks:

   ```bash
   node tests/run-tests.js
   node tests/installer.test.js
   node tests/changelog.test.js
   node tests/budget.test.js
   node tests/demo.test.js
   node scripts/validate_diagram.js assets/*.html examples/*.html
   ```

   If you changed `examples/shop-file.html` or how cases look, rebuild the README preview with `node docs/build-demo-svg.js` first.
4. Open the templates and examples you touched in a browser and look at them in light and dark themes. Play the cases of interactive examples.
5. Add a line under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md) (`### Features` or `### Fixes`) for any change a user would notice.
6. Open a pull request and fill in the template.

## Adding an icon

An icon has to work in both modes, so it lives in three places that `tests/budget.test.js` keeps in sync:

- a row in [references/icons.md](references/icons.md) (what it is for, the file mode symbol, the Tabler class),
- the Tabler name in `TABLER_ICONS` in [scripts/validate_diagram.js](scripts/validate_diagram.js), after checking it exists in the current Tabler Icons webfont as an outline icon,
- a `<symbol id="i-...">` in [assets/file-template.html](assets/file-template.html), drawn on a 24x24 grid with a 2px round stroke, in the same style as the others.

## Reporting a validator gap

If the validator printed `OK` for a diagram that still looked broken (an arrow through a label, a cramped legend), open an issue with the diagram file attached. A fix adds the check to `scripts/validate_diagram.js` and a broken copy to `tests/run-tests.js` that proves it.

## Releases

Maintainers release by merging a pull request that sets a new version in `package.json` and its section in `CHANGELOG.md`, then clicking Run workflow on the `release` workflow, which publishes to npm and creates the tag and GitHub release with notes from `CHANGELOG.md`. See the Releasing section of [AGENTS.md](AGENTS.md).

By contributing you agree that your contributions are licensed under the [MIT License](LICENSE), and to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
