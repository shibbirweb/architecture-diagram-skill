#!/usr/bin/env node
// Checks that docs/img/demo.svg, the README preview, matches what docs/build-demo-svg.js builds
// from examples/shop-file.html today, so the README never shows an old diagram.
// Usage: node tests/demo.test.js
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const {spawnSync} = require('child_process');

const ROOT = path.join(__dirname, '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'architecture-diagram-skill-demo-'));
const EM_DASH = String.fromCharCode(0x2014);
let failures = 0;

function report(name, ok, detail) {
  console.log(`${ok ? 'pass' : 'FAIL'}  ${name}${detail ? ` (${detail})` : ''}`);
  if (!ok) {
    failures++;
  }
}

try {
  const fresh = path.join(TMP, 'demo.svg');
  const res = spawnSync(process.execPath, [path.join(ROOT, 'docs', 'build-demo-svg.js'), path.join(ROOT, 'examples', 'shop-file.html'), fresh], {encoding: 'utf8'});
  report('docs/build-demo-svg.js runs', res.status === 0, (res.stderr || '').trim());
  const committed = path.join(ROOT, 'docs', 'img', 'demo.svg');
  const same = fs.existsSync(fresh) && fs.existsSync(committed) && fs.readFileSync(fresh, 'utf8') === fs.readFileSync(committed, 'utf8');
  report('docs/img/demo.svg is up to date (run node docs/build-demo-svg.js)', same);
  const svg = fs.existsSync(committed) ? fs.readFileSync(committed, 'utf8') : '';
  report('the demo has no script, so GitHub shows it', !/<script/i.test(svg));
  report('the demo has no em-dash', !svg.includes(EM_DASH));
  report('README.md shows the demo', fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8').includes('](docs/img/demo.svg)'));
} finally {
  fs.rmSync(TMP, {recursive: true, force: true});
}

console.log(failures ? `\n${failures} test(s) failed` : '\nall tests passed');
process.exit(failures ? 1 : 0);
