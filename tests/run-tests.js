#!/usr/bin/env node
// Runs the validator on the templates and examples, and on broken copies of them.
// Usage: node tests/run-tests.js
// Broken copies are written to a temporary folder that is removed at the end.
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const {spawnSync} = require('child_process');

const ROOT = path.join(__dirname, '..');
const VALIDATOR = path.join(ROOT, 'scripts', 'validate_diagram.js');
const EM_DASH = String.fromCharCode(0x2014);
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'architecture-diagram-skill-tests-'));

const GOOD = [
  'assets/file-template.html',
  'assets/widget-template.html',
  'examples/shop-file.html',
  'examples/shop-widget.html',
  'examples/multi-region-file.html',
];

let failures = 0;
let counter = 0;

function validate(file) {
  const res = spawnSync(process.execPath, [VALIDATOR, file].filter(Boolean), {encoding: 'utf8'});
  return {code: res.status, output: (res.stdout || '') + (res.stderr || '')};
}

function report(name, ok, output) {
  console.log(`${ok ? 'pass' : 'FAIL'}  ${name}`);
  if (!ok) {
    failures++;
    console.log(String(output || '').trim().split('\n').map(l => '      ' + l).join('\n'));
  }
}

// Copies a good file, replaces each {from, to} (the text must be there exactly once), returns the path.
function broken(source, changes) {
  let text = fs.readFileSync(path.join(ROOT, source), 'utf8');
  changes.forEach(({from, to}) => {
    const count = text.split(from).length - 1;
    if (count !== 1) {
      throw new Error(`"${from}" appears ${count} times in ${source}; the test needs exactly one`);
    }
    text = text.replace(from, to);
  });
  counter++;
  const file = path.join(TMP, `case-${counter}${path.extname(source)}`);
  fs.writeFileSync(file, text);
  return file;
}

function expectFail(name, source, changes, needle) {
  let file;
  try {
    file = broken(source, changes);
  } catch (error) {
    report(name, false, error.message);
    return;
  }
  const res = validate(file);
  report(name, res.code === 1 && res.output.includes(needle), res.output);
}

function expectWarn(name, source, changes, needle) {
  const file = broken(source, changes);
  const res = validate(file);
  report(name, res.code === 0 && res.output.startsWith('OK') && res.output.includes(needle), res.output);
}

const SHOP = 'examples/shop-file.html';
const WIDGET = 'examples/shop-widget.html';
const WIDE = 'examples/multi-region-file.html';

try {
  GOOD.forEach(file => {
    const res = validate(path.join(ROOT, file));
    report(`${file} passes with no warnings`, res.code === 0 && res.output.startsWith('OK') && !res.output.includes('warning'), res.output);
  });

  const res = validate(null);
  report('no file prints usage and exits 2', res.code === 2 && res.output.includes('Usage'), res.output);

  // Canvas
  expectFail('widget viewBox width other than 680', WIDGET,
    [{from: 'viewBox="0 0 680 540"', to: 'viewBox="0 0 600 540"'}], 'viewBox width 600');
  expectFail('file viewBox width other than 680 or 960', WIDE,
    [{from: 'viewBox="0 0 960 720"', to: 'viewBox="0 0 900 720"'}], 'viewBox width 900');
  expectFail('svg without width 100%', SHOP,
    [{from: '<svg width="100%"', to: '<svg width="680"'}], 'width="100%"');
  expectFail('svg without role and title', SHOP,
    [{from: ' role="img"', to: ''}], 'role="img"');
  expectFail('two svg elements', SHOP,
    [{from: '<div class="legend">', to: '<svg viewBox="0 0 10 10"></svg><div class="legend">'}], 'found 2 <svg>');
  expectFail('a transform attribute', SHOP,
    [{from: '<g id="t-shopper" class="tile c-gray" data-cat="outside"><rect x="40"', to: '<g id="t-shopper" class="tile c-gray" data-cat="outside" transform="translate(4 0)"><rect x="40"'}], 'has a transform');
  expectFail('a tile outside the viewBox', SHOP,
    [{from: 'viewBox="0 0 680 540"', to: 'viewBox="0 0 680 480"'}], 'outside the viewBox');
  expectWarn('a viewBox much taller than the drawing warns', SHOP,
    [{from: 'viewBox="0 0 680 540"', to: 'viewBox="0 0 680 640"'}], 'taller than the drawing');

  // Connectors
  expectFail('connector path without fill none', SHOP,
    [{from: 'd="M80 120 H157" fill="none"', to: 'd="M80 120 H157"'}], 'needs fill="none"');
  expectFail('connector without a dash pattern', SHOP,
    [{from: 'd="M80 120 H157" fill="none" stroke="var(--text-secondary)" stroke-width="1" stroke-dasharray="3 3"', to: 'd="M80 120 H157" fill="none" stroke="var(--text-secondary)" stroke-width="1"'}], 'needs stroke-dasharray');
  expectFail('connector without an arrow head', SHOP,
    [{from: 'd="M80 120 H157" fill="none" stroke="var(--text-secondary)" stroke-width="1" stroke-dasharray="3 3" marker-end="url(#arrow)"', to: 'd="M80 120 H157" fill="none" stroke="var(--text-secondary)" stroke-width="1" stroke-dasharray="3 3"'}], 'no marker-end');
  expectFail('connector pointing at a missing marker', SHOP,
    [{from: 'd="M80 120 H157" fill="none" stroke="var(--text-secondary)" stroke-width="1" stroke-dasharray="3 3" marker-end="url(#arrow)"', to: 'd="M80 120 H157" fill="none" stroke="var(--text-secondary)" stroke-width="1" stroke-dasharray="3 3" marker-end="url(#head)"'}], 'is not a <marker>');
  expectFail('a curved connector', SHOP,
    [{from: 'd="M80 120 H157"', to: 'd="M80 120 C100 100 140 100 157 120"'}], 'use only M, L, H and V');
  expectFail('a diagonal connector', SHOP,
    [{from: 'd="M80 120 H157"', to: 'd="M80 120 L157 126"'}], 'diagonal segment');
  expectFail('a connector through a tile', SHOP,
    [{from: 'd="M360 114 H567"', to: 'd="M360 114 H460 V300 H567"'}], 'crosses tile');
  expectFail('a vertical connector through the label under a tile', SHOP,
    [{from: 'd="M440 214 H340 V277"', to: 'd="M340 140 V277"'}], 'crosses the label "Orders API"');
  expectFail('a connector through a container title', SHOP,
    [{from: 'd="M320 132 H300 V450 H317"', to: 'd="M320 132 H300 V60 H300 V450 H317"'}], 'crosses the label "Backend"');
  expectFail('a connector ending far from any tile', SHOP,
    [{from: 'd="M80 120 H157"', to: 'd="M80 120 H100 V180"'}], 'is not within 16px');
  expectFail('a connector ending inside a tile', SHOP,
    [{from: 'd="M80 120 H157"', to: 'd="M80 120 H170"'}], 'is inside a tile');
  expectWarn('two connectors on the same stretch warn', SHOP,
    [{from: 'd="M360 300 H567"', to: 'd="M360 312 H567"'}], 'share a stretch of line');

  // Labels, tiles, containers
  expectFail('two labels overlapping', SHOP,
    [{from: 'x="460" y="104" text-anchor="middle" dominant-baseline="central" data-for="c-orders-api-to-database">orders', to: 'x="340" y="154" text-anchor="middle" dominant-baseline="central" data-for="c-orders-api-to-database">orders'}], 'overlap');
  expectFail('a label over a tile', SHOP,
    [{from: 'x="460" y="104" text-anchor="middle" dominant-baseline="central" data-for="c-orders-api-to-database">orders', to: 'x="590" y="120" text-anchor="middle" dominant-baseline="central" data-for="c-orders-api-to-database">orders'}], 'overlaps the tile');
  expectFail('a label across a dashed border', SHOP,
    [{from: 'x="260" y="110" text-anchor="middle" dominant-baseline="central" data-for="c-storefront-to-orders-api">REST', to: 'x="280" y="110" text-anchor="middle" dominant-baseline="central" data-for="c-storefront-to-orders-api">REST'}], 'crosses the dashed border');
  expectFail('a tile across a dashed border', SHOP,
    [{from: '<rect x="160" y="100" width="40" height="40" rx="8"/><use href="#i-browser" x="168" y="108"', to: '<rect x="225" y="100" width="40" height="40" rx="8"/><use href="#i-browser" x="233" y="108"'}], 'crosses the dashed border');
  expectFail('two tiles overlapping', SHOP,
    [{from: '<rect x="440" y="190" width="40" height="40" rx="8"/>', to: '<rect x="330" y="280" width="40" height="40" rx="8"/>'}], 'overlap');
  expectFail('a container without a title', SHOP,
    [{from: '<text class="th container-title" x="132"', to: '<text class="th" x="132"'}], 'has no <text class="th container-title">');
  expectFail('a solid container', SHOP,
    [{from: '<rect id="k-browser" class="container" x="120" y="60" width="120" height="140" rx="10" fill="none" stroke="var(--text-muted)" stroke-width="1" stroke-dasharray="6 4"/>', to: '<rect id="k-browser" class="container" x="120" y="60" width="120" height="140" rx="10" fill="none" stroke="var(--text-muted)" stroke-width="1"/>'}], 'containers are dashed');
  expectFail('containers that partly overlap', SHOP,
    [{from: '<rect id="k-browser" class="container" x="120" y="60" width="120" height="140"', to: '<rect id="k-browser" class="container" x="120" y="60" width="180" height="140"'}], 'containers overlap');
  expectFail('text with tspan', SHOP,
    [{from: '>Shopper</text>', to: '><tspan>Shopper</tspan></text>'}], 'uses <tspan>');
  expectFail('text without a size class', SHOP,
    [{from: '<text class="ts" x="60" y="154"', to: '<text x="60" y="154"'}], 'needs class t, ts or th');
  expectWarn('a Title Case label warns', SHOP,
    [{from: '>Job queue</text>', to: '>Job Queue</text>'}], 'Title Case');

  // Fonts and characters
  expectFail('a 16px font size in CSS', SHOP,
    [{from: '.title { margin: 0; font-size: 14px;', to: '.title { margin: 0; font-size: 16px;'}], 'font size 16px');
  expectFail('a font-size attribute other than 12 or 14', SHOP,
    [{from: '<text class="ts" x="60" y="154"', to: '<text class="ts" font-size="11" x="60" y="154"'}], 'font-size="11"');
  expectFail('font weight 600', SHOP,
    [{from: '.title { margin: 0; font-size: 14px; font-weight: 500;', to: '.title { margin: 0; font-size: 14px; font-weight: 600;'}], 'font-weight 600');
  expectFail('an em-dash anywhere', SHOP,
    [{from: '>Shopper</text>', to: `>Shopper ${EM_DASH} buyer</text>`}], 'em-dash');

  // Tiles, categories, legend
  expectFail('a tile without a category', SHOP,
    [{from: '<g id="t-shopper" class="tile c-gray" data-cat="outside"><rect x="40"', to: '<g id="t-shopper" class="tile c-gray"><rect x="40"'}], 'has no data-cat');
  expectFail('a file mode tile pointing at a missing icon', SHOP,
    [{from: 'href="#i-user"', to: 'href="#i-robot"'}], 'not a <symbol>');
  expectFail('a widget tile without an icon', WIDGET,
    [{from: '<i class="ti ti-user" style="font-size:22px" aria-hidden="true"></i>', to: ''}], 'has no <i class="ti ti-..."> icon');
  expectFail('a filled Tabler icon', WIDGET,
    [{from: 'ti ti-user"', to: 'ti ti-user-filled"'}], 'filled icon');
  expectWarn('an unlisted Tabler icon warns', WIDGET,
    [{from: 'ti ti-user"', to: 'ti ti-robot"'}], 'not in references/icons.md');
  expectFail('a category missing from the legend', SHOP,
    [{from: '<span class="legend-item" data-cat="queue"><span class="legend-swatch c-amber"></span>Queues</span>', to: ''}], 'missing from the legend');
  expectFail('a legend item no tile uses', SHOP,
    [{from: '<div class="legend">', to: '<div class="legend">\n      <span class="legend-item" data-cat="cache"><span class="legend-swatch c-blue"></span>Caches</span>'}], 'which no tile uses');
  expectFail('no legend at all', SHOP,
    [{from: 'class="legend-item" data-cat="screen"', to: 'data-cat="screen"'}, {from: 'class="legend-item" data-cat="service"', to: 'data-cat="service"'}, {from: 'class="legend-item" data-cat="queue"', to: 'data-cat="queue"'}, {from: 'class="legend-item" data-cat="data"', to: 'data-cat="data"'}, {from: 'class="legend-item" data-cat="outside"', to: 'data-cat="outside"'}, {from: 'class="legend-item" data-style="future"', to: 'data-style="future"'}], 'no legend');
  expectFail('one category in two colours', SHOP,
    [{from: '<g id="t-worker" class="tile c-coral" data-cat="service"><rect x="320" y="280"', to: '<g id="t-worker" class="tile c-pink" data-cat="service"><rect x="320" y="280"'}], 'uses c-pink here');
  expectFail('a legend swatch in another colour than its tiles', WIDGET,
    [{from: 'data-cat="queue" style="display:inline-flex;align-items:center;gap:6px"><span class="legend-swatch" style="background:#BA7517', to: 'data-cat="queue" style="display:inline-flex;align-items:center;gap:6px"><span class="legend-swatch" style="background:#378ADD'}], 'legend swatch for "queue"');
  expectFail('two categories sharing a colour', SHOP,
    [{from: '<g id="t-job-queue" class="tile c-amber" data-cat="queue">', to: '<g id="t-job-queue" class="tile c-coral" data-cat="queue">'}, {from: 'legend-swatch c-amber', to: 'legend-swatch c-coral'}], 'share the colour');
  expectFail('more than five categories', SHOP,
    [{from: '<g id="t-shopper" class="tile c-gray" data-cat="outside"><rect x="40"', to: '<g id="t-shopper" class="tile c-blue" data-cat="people"><rect x="40"'}, {from: '<div class="legend">', to: '<div class="legend">\n      <span class="legend-item" data-cat="people"><span class="legend-swatch c-blue"></span>People</span>'}], '6 tile categories');
  expectFail('a future tile without a planned legend item', SHOP,
    [{from: '<span class="legend-item" data-style="future"><span class="legend-swatch future"></span>Planned</span>', to: ''}], 'no data-style="future" item');
  expectFail('a planned legend item without a future tile', SHOP,
    [{from: 'class="tile c-teal future"', to: 'class="tile c-teal"'}], 'no tile is marked future');

  // Interactive diagrams
  const STATIC = 'assets/file-template.html';
  expectFail('a cases block that is not JSON', SHOP,
    [{from: '"cases": [', to: '"cases": [,'}], 'not valid JSON');
  expectFail('a case step on a missing connector', SHOP,
    [{from: '"conn": "c-worker-to-email-provider"', to: '"conn": "c-worker-to-sms"'}], 'is not the id of a connector');
  expectFail('a case step that starts where the case never went', SHOP,
    [{from: '"conn": "c-job-queue-to-worker",\n          "caption": "The worker takes the job from the queue."\n        },\n        {\n          "conn": "c-worker-to-email-provider"', to: '"conn": "c-orders-api-to-database",\n          "caption": "The worker takes the job from the queue."\n        },\n        {\n          "conn": "c-worker-to-email-provider"'}], 'which no earlier step of the case reached');
  expectFail('an error step that is not the last step', SHOP,
    [{from: '"caption": "The API charges the card with the payment provider."', to: '"caption": "The API charges the card with the payment provider.",\n          "error": true'}], 'must be the last step');
  expectFail('an unknown step field', SHOP,
    [{from: '"caption": "The API charges the card with the payment provider."', to: '"caption": "The API charges the card with the payment provider.",\n          "reverse": true'}], 'unknown field "reverse"');
  expectFail('two cases with one id', SHOP,
    [{from: '"id": "declined"', to: '"id": "order"'}], 'is used twice');
  expectFail('a changed runtime', SHOP,
    [{from: "var duration = Math.max(500, Math.min(1400, length * 5));", to: "var duration = 300;"}], 'differs from assets/interactive-runtime.js');
  expectFail('cases without the runtime', WIDGET,
    [{from: "<script>\n(function () {", to: "<script type=\"text/plain\">\n(function () {"}, {from: "  var dataNode = document.querySelector('script.diagram-cases');", to: "  var dataNode = null;"}], 'needs one <script> holding');
  expectFail('cases without the controls', SHOP,
    [{from: '<div class="diagram-controls"></div>', to: ''}], 'diagram-controls');
  expectFail('data-to that names the wrong tile', SHOP,
    [{from: 'data-from="t-shopper" data-to="t-storefront"', to: 'data-from="t-shopper" data-to="t-database"'}], 'away from it');
  expectFail('data-from that names no tile', SHOP,
    [{from: 'data-from="t-shopper" data-to="t-storefront"', to: 'data-from="t-buyer" data-to="t-storefront"'}], 'not the id of a tile or container');
  expectFail('a label for a missing id', STATIC,
    [{from: 'data-for="t-web-app">', to: 'data-for="t-web">'}], 'is not an id in the diagram');
  expectFail('controls without cases', STATIC,
    [{from: '</main>', to: '<div class="diagram-controls"></div>\n  </main>'}], 'there is no <script type="application/json" class="diagram-cases">');
} finally {
  fs.rmSync(TMP, {recursive: true, force: true});
}

console.log(failures ? `\n${failures} test(s) failed` : '\nall tests passed');
process.exit(failures ? 1 : 0);
