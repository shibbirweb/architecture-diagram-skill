#!/usr/bin/env node
// Builds docs/img/demo.svg, the looping preview shown in README.md, from an interactive example.
// GitHub removes scripts from READMEs, so the preview plays the cases with SVG animation
// (no script), the same way assets/interactive-runtime.js plays them: dim, a dot along each
// arrow, tiles lighting up, a ring on the newest tile and a caption per step.
// Usage: node docs/build-demo-svg.js [example.html] [out.svg]
// Defaults: examples/shop-file.html and docs/img/demo.svg. Run it after changing that example.
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SOURCE = path.resolve(process.argv[2] || path.join(ROOT, 'examples', 'shop-file.html'));
const OUT = path.resolve(process.argv[3] || path.join(ROOT, 'docs', 'img', 'demo.svg'));

const INTRO = 1.2;
const HOLD = 0.7;
const END_HOLD = 2.2;
const DIM = 0.2;
const CHAR_12 = 6.6;
const ACCENT = '#378ADD';
const ERROR = '#E24B4A';
const PALETTE = {
  gray: '#888780', purple: '#7F77DD', coral: '#D85A30', teal: '#1D9E75',
  amber: '#BA7517', blue: '#378ADD', pink: '#D4537E', green: '#639922',
};

const html = fs.readFileSync(SOURCE, 'utf8');
const svgMatch = html.match(/<svg width="100%" viewBox="0 0 (\d+) (\d+)" role="img">([\s\S]*?)<\/svg>/);
if (!svgMatch) {
  throw new Error(`${SOURCE}: no diagram <svg> found`);
}
const W = Number(svgMatch[1]);
const H = Number(svgMatch[2]);
const inner = svgMatch[3];
const defs = inner.match(/<defs>[\s\S]*?<\/defs>/)[0];
const title = (inner.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || 'Diagram';
const drawn = inner.slice(inner.indexOf('</defs>') + '</defs>'.length).trim().split('\n').map(l => l.trim()).filter(Boolean);
const casesText = (html.match(/<script type="application\/json" class="diagram-cases">([\s\S]*?)<\/script>/) || [])[1];
if (!casesText) {
  throw new Error(`${SOURCE}: no cases block; the demo needs an interactive example`);
}
const cases = JSON.parse(casesText).cases;
const legend = [...html.matchAll(/<span class="legend-item" data-(cat|style)="([^"]+)"><span class="legend-swatch ([^"]*)"><\/span>([^<]+)<\/span>/g)]
  .map(m => ({future: m[1] === 'style', colour: (m[3].match(/c-([a-z]+)/) || [])[1], name: m[4]}));

const attr = (line, name) => (line.match(new RegExp(`\\s${name}="([^"]*)"`)) || [])[1];

// Connectors: geometry from their d, ends from data-from and data-to.
const conns = new Map();
drawn.filter(l => l.startsWith('<path ')).forEach(l => {
  const d = attr(l, 'd');
  const points = [];
  let x = 0;
  let y = 0;
  (d.match(/[MHV]\s*-?[\d.]+(?:\s+-?[\d.]+)?/g) || []).forEach(token => {
    const nums = token.slice(1).trim().split(/\s+/).map(Number);
    if (token[0] === 'M') {
      [x, y] = nums;
    } else if (token[0] === 'H') {
      x = nums[0];
    } else {
      y = nums[0];
    }
    points.push({x, y});
  });
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    length += Math.abs(points[i].x - points[i - 1].x) + Math.abs(points[i].y - points[i - 1].y);
  }
  conns.set(attr(l, 'id'), {d, length, from: attr(l, 'data-from'), to: attr(l, 'data-to')});
});

// Tile boxes, for the ring.
const boxes = new Map();
drawn.filter(l => l.includes('class="tile')).forEach(l => {
  const rect = l.match(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/);
  boxes.set(attr(l, 'id'), {x: +rect[1], y: +rect[2], w: +rect[3], h: +rect[4]});
});
drawn.filter(l => l.includes('class="container"')).forEach(l => {
  boxes.set(attr(l, 'id'), {x: +attr(l, 'x'), y: +attr(l, 'y'), w: +attr(l, 'width'), h: +attr(l, 'height')});
});

// The timeline: for each case an intro with everything shown, then its steps, then a hold.
const timeline = [];
let clock = 0;
cases.forEach((item, caseIndex) => {
  const segment = {caseIndex, start: clock, steps: []};
  clock += INTRO;
  item.steps.forEach((step, i) => {
    const conn = conns.get(step.conn);
    const travel = Math.max(0.5, Math.min(1.4, conn.length * 0.005));
    segment.steps.push({caption: step.caption, error: Boolean(step.error), connId: step.conn, conn, start: clock, arrive: clock + travel});
    clock += travel + (i === item.steps.length - 1 ? 0 : HOLD);
  });
  clock += END_HOLD;
  segment.end = clock;
  timeline.push(segment);
});
const TOTAL = clock;

// For every id that can light up: the moment it turns on in each case, or null.
function onTimes(id) {
  return timeline.map(segment => {
    let first = null;
    const mark = t => {
      first = first === null ? t : Math.min(first, t);
    };
    segment.steps.forEach(step => {
      if (step.connId === id || step.conn.from === id) {
        mark(step.start);
      }
      if (step.conn.to === id) {
        mark(step.arrive);
      }
    });
    return first;
  });
}

const fmt = n => String(Math.round(n * 1000) / 1000);
const kt = t => fmt(t / TOTAL);

// A discrete animation from a list of [time, value], starting at time 0.
function discrete(attribute, changes) {
  const merged = [];
  changes.sort((a, b) => a[0] - b[0]).forEach(([t, v]) => {
    if (merged.length && Math.abs(merged[merged.length - 1][0] - t) < 1e-6) {
      merged[merged.length - 1][1] = v;
    } else {
      merged.push([t, v]);
    }
  });
  if (merged[0][0] > 0) {
    merged.unshift([0, merged[0][1]]);
  }
  return `<animate attributeName="${attribute}" calcMode="discrete" dur="${fmt(TOTAL)}s" repeatCount="indefinite" keyTimes="${merged.map(([t]) => kt(t)).join(';')}" values="${merged.map(([, v]) => v).join(';')}"/>`;
}

function opacityFor(id) {
  const ons = onTimes(id);
  const changes = [[0, 1]];
  timeline.forEach((segment, k) => {
    const firstStep = segment.steps[0].start;
    changes.push([segment.start, 1]);
    changes.push([firstStep, ons[k] !== null && ons[k] <= firstStep ? 1 : DIM]);
    if (ons[k] !== null && ons[k] > firstStep) {
      changes.push([ons[k], 1]);
    }
  });
  return discrete('opacity', changes);
}

// Highlighted copies of a connector, shown while it is part of the playing case: one in the
// text colour, one in red for error steps. Animating opacity works everywhere; animating a
// colour given as a CSS variable does not.
function highlights(id) {
  const conn = conns.get(id);
  const copies = [];
  [false, true].forEach(error => {
    const changes = [[0, 0]];
    timeline.forEach(segment => {
      changes.push([segment.start, 0]);
      segment.steps.filter(step => step.connId === id && step.error === error).forEach(step => {
        changes.push([step.start, 1]);
      });
    });
    if (changes.some(([, v]) => v === 1)) {
      const colour = error ? ERROR : 'var(--fg)';
      copies.push(`<path d="${conn.d}" fill="none" stroke="${colour}" stroke-width="1.6" stroke-dasharray="3 3" marker-end="url(#arrow)" opacity="0">${discrete('opacity', changes)}</path>`);
    }
  });
  return copies;
}

// Rewrite the drawing with an animation on every element that dims.
const body = drawn.map(line => {
  const id = attr(line, 'id');
  const forId = attr(line, 'data-for');
  if (line.startsWith('<g ') && line.includes('class="tile')) {
    return line.replace(/<\/g>$/, `${opacityFor(id)}</g>`);
  }
  if (line.startsWith('<path ')) {
    return line.replace(/\/>$/, `>${opacityFor(id)}</path>`)
      .replace(/ stroke="var\(--text-secondary\)"/, ' stroke="var(--line)"');
  }
  if (line.startsWith('<text ') && forId) {
    return line.replace(/<\/text>$/, `${opacityFor(forId)}</text>`);
  }
  return line;
});

function visibleBetween(from, to) {
  return discrete('opacity', [[0, 0], [from, 1], [to, 0]]);
}

const overlay = [];
conns.forEach((conn, id) => highlights(id).forEach(copy => overlay.push(copy)));
timeline.forEach(segment => {
  segment.steps.forEach((step, i) => {
    const colour = step.error ? ERROR : ACCENT;
    const next = i + 1 < segment.steps.length ? segment.steps[i + 1].start : segment.end;
    const keyFrom = kt(step.start);
    const keyTo = kt(step.arrive);
    overlay.push(`<circle r="4.5" fill="${colour}" opacity="0">${visibleBetween(step.start, step.arrive)}<animateMotion dur="${fmt(TOTAL)}s" repeatCount="indefinite" path="${step.conn.d}" keyPoints="0;0;1;1" keyTimes="0;${keyFrom};${keyTo};1" calcMode="linear"/></circle>`);
    const b = boxes.get(step.conn.to);
    if (b) {
      overlay.push(`<rect x="${b.x - 4}" y="${b.y - 4}" width="${b.w + 8}" height="${b.h + 8}" rx="11" fill="none" stroke="${colour}" stroke-width="2" opacity="0">${visibleBetween(step.arrive, next)}</rect>`);
    }
  });
});

// Below the drawing: legend, case buttons, caption.
const extra = [];
let y = H + 4;
let x = 40;
legend.forEach(item => {
  const swatch = item.future
    ? `<rect x="${x}" y="${y - 6}" width="12" height="12" rx="3" fill="none" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="3 2"/>`
    : `<rect x="${x}" y="${y - 6}" width="12" height="12" rx="3" fill="${PALETTE[item.colour]}"/>`;
  extra.push(swatch);
  extra.push(`<text class="ts" x="${x + 18}" y="${y}" dominant-baseline="central">${item.name}</text>`);
  x += 18 + item.name.length * CHAR_12 + 16;
});
y += 30;
x = 40;
timeline.forEach(segment => {
  const label = cases[segment.caseIndex].title;
  const w = Math.round(label.length * CHAR_12 + 20);
  extra.push(`<rect x="${x}" y="${y - 12}" width="${w}" height="24" rx="6" fill="none" stroke="var(--muted)" stroke-width="1"/>`);
  extra.push(`<rect x="${x}" y="${y - 12}" width="${w}" height="24" rx="6" fill="none" stroke="${ACCENT}" stroke-width="1.5" opacity="0">${visibleBetween(segment.start, segment.end)}</rect>`);
  extra.push(`<text class="ts" x="${x + 10}" y="${y}" dominant-baseline="central" style="fill:var(--fg)">${label}</text>`);
  x += w + 8;
});
y += 34;
timeline.forEach(segment => {
  const nextStart = segment.steps[0].start;
  extra.push(`<text class="t" x="40" y="${y}" dominant-baseline="central" opacity="0">Playing: ${cases[segment.caseIndex].title}${visibleBetween(segment.start, nextStart)}</text>`);
  segment.steps.forEach((step, i) => {
    const next = i + 1 < segment.steps.length ? segment.steps[i + 1].start : segment.end;
    const fill = step.error ? ' style="fill:var(--danger)"' : '';
    extra.push(`<text class="t" x="40" y="${y}" dominant-baseline="central" opacity="0"${fill}>${i + 1}. ${step.caption}${visibleBetween(step.start, next)}</text>`);
  });
});
const height = y + 24;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${height}" width="${W}" height="${height}" role="img">
<title>${title}: interactive cases, playing on a loop</title>
<desc>Each case dims the diagram, moves a dot along every arrow in turn, lights each tile as it is reached and shows a caption per step. In a browser the reader clicks the cases; this preview plays them in turn.</desc>
<style>
  svg { --fg: #2c2c2a; --sec: #5f5e5a; --muted: #888780; --line: #5f5e5a; --danger: #A32D2D; --text-muted: #888780; --bg: #ffffff; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  @media (prefers-color-scheme: dark) {
    svg { --fg: #f1efe8; --sec: #b4b2a9; --muted: #888780; --line: #b4b2a9; --danger: #F09595; --text-muted: #888780; --bg: #0d1117; }
  }
  .t { font-size: 14px; fill: var(--fg); }
  .th { font-size: 14px; font-weight: 500; fill: var(--fg); }
  .ts { font-size: 12px; fill: var(--sec); }
  .tile rect { fill: var(--c); stroke: var(--c); stroke-width: 1.5; }
  .tile use { color: #ffffff; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .tile.future rect { fill: none; stroke-dasharray: 4 3; }
  .tile.future use { color: var(--c); }
${Object.entries(PALETTE).map(([name, hex]) => `  .c-${name} { --c: ${hex}; }`).join('\n')}
</style>
<rect width="100%" height="100%" fill="var(--bg)"/>
${defs}
${body.join('\n')}
${overlay.join('\n')}
${extra.join('\n')}
</svg>
`;

fs.mkdirSync(path.dirname(OUT), {recursive: true});
fs.writeFileSync(OUT, svg);
console.log(`wrote ${path.relative(process.cwd(), OUT)} (${cases.length} cases, ${fmt(TOTAL)}s loop, ${Math.round(svg.length / 1024)} KB)`);
