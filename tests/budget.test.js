#!/usr/bin/env node
// Checks the context budget of the skill: what loads in every session (the description),
// what loads when the skill is used (SKILL.md) and each reference file, plus a few rules
// about how the files fit together.
// Usage: node tests/budget.test.js
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const REFERENCES = path.join(ROOT, 'references');
// Hosts load the description into every session, before the skill is called, so it stays tiny.
// SKILL.md loads when the skill is called; it routes to references, which load only when a step needs them.
const MAX_DESCRIPTION_CHARS = 300;
const MAX_SKILL_LINES = 80;
const MAX_SKILL_TOKENS = 1200;
const MAX_REFERENCE_LINES = 200;
const EM_DASH = String.fromCharCode(0x2014);

let failures = 0;

function report(name, ok, detail) {
  console.log(`${ok ? 'pass' : 'FAIL'}  ${name}${detail ? ` (${detail})` : ''}`);
  if (!ok) {
    failures++;
  }
}

function read(file) {
  return fs.readFileSync(path.join(ROOT, file), 'utf8');
}

function lineCount(text) {
  return text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
}

// A rough token count: about four characters per token for English prose.
function tokens(text) {
  return Math.round(text.length / 4);
}

const skill = read('SKILL.md');
const frontmatter = /^---\n([\s\S]*?)\n---\n/.exec(skill);
const field = name => (frontmatter ? (new RegExp(`^${name}: (.*)$`, 'm').exec(frontmatter[1]) || [])[1] : undefined);
const description = field('description');

report('SKILL.md name is architecture-diagram-skill, the folder and package name', field('name') === 'architecture-diagram-skill');
report('SKILL.md has a description in its frontmatter', Boolean(description));
if (description) {
  report(`description is at most ${MAX_DESCRIPTION_CHARS} characters`,
    description.length <= MAX_DESCRIPTION_CHARS,
    `${description.length} characters, about ${tokens(description)} tokens`);
}
report(`SKILL.md is at most ${MAX_SKILL_LINES} lines and about ${MAX_SKILL_TOKENS} tokens`,
  lineCount(skill) <= MAX_SKILL_LINES && tokens(skill) <= MAX_SKILL_TOKENS,
  `${lineCount(skill)} lines, about ${tokens(skill)} tokens`);
report('SKILL.md tells the agent to open references only when a step needs them', /Open it when you reach that step/.test(skill));

const referenceFiles = fs.readdirSync(REFERENCES).filter(f => f.endsWith('.md')).sort();
referenceFiles.forEach(file => {
  const text = read(path.join('references', file));
  report(`references/${file} is at most ${MAX_REFERENCE_LINES} lines`,
    lineCount(text) <= MAX_REFERENCE_LINES,
    `${lineCount(text)} lines, about ${tokens(text)} tokens`);
  report(`references/${file} is named in SKILL.md`, skill.includes(`references/${file}`));
});

['assets/file-template.html', 'assets/widget-template.html', 'assets/interactive-runtime.js', 'scripts/validate_diagram.js'].forEach(file => {
  report(`${file} exists and is named in SKILL.md`, fs.existsSync(path.join(ROOT, file)) && skill.includes(file.replace(/^scripts\//, 'scripts/')));
});

// The icon list in the validator, the table in references/icons.md and the symbols in the
// file template must agree, so every icon the docs offer works in both modes.
const {TABLER_ICONS} = require(path.join(ROOT, 'scripts', 'validate_diagram.js'));
const iconsDoc = read('references/icons.md');
const rows = [...iconsDoc.matchAll(/^\| [^|]+ \| `(i-[\w-]+)` \| `(ti-[\w-]+)` \|$/gm)];
const docTabler = new Set(rows.map(r => r[2]));
const docSymbols = new Set(rows.map(r => r[1]));
const template = read('assets/file-template.html');
const templateSymbols = new Set([...template.matchAll(/<symbol id="(i-[\w-]+)"/g)].map(m => m[1]));
const same = (a, b) => a.size === b.size && [...a].every(x => b.has(x));
report('references/icons.md lists the same Tabler names as the validator', same(docTabler, TABLER_ICONS),
  `${docTabler.size} in the doc, ${TABLER_ICONS.size} in the validator`);
report('references/icons.md lists the same symbols as the file template', same(docSymbols, templateSymbols),
  `${docSymbols.size} in the doc, ${templateSymbols.size} in the template`);

// No em-dash in any shipped text file.
const shipped = ['SKILL.md', 'README.md', 'INSTALL.md', 'AGENTS.md', 'CHANGELOG.md', 'llms.txt']
  .concat(referenceFiles.map(f => `references/${f}`));
shipped.filter(f => fs.existsSync(path.join(ROOT, f))).forEach(file => {
  report(`${file} has no em-dash`, !read(file).includes(EM_DASH));
});

console.log(failures ? `\n${failures} test(s) failed` : '\nall tests passed');
process.exit(failures ? 1 : 0);
