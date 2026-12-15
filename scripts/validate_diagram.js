#!/usr/bin/env node
// Checks an architecture diagram built from assets/file-template.html (file mode, a whole page)
// or assets/widget-template.html (widget mode, a fragment for an inline visual).
// Usage: node scripts/validate_diagram.js <diagram.html> [<more.html> ...]
// Prints OK (with any warnings) or FAIL with one line per problem. Node 18 or newer, no dependencies.
'use strict';

const fs = require('fs');
const path = require('path');

const EM_DASH = String.fromCharCode(0x2014);
const WIDGET_WIDTHS = [680];
const FILE_WIDTHS = [680, 960];
const FONT_SIZES = [12, 14];
const FONT_WEIGHTS = ['400', '500', 'normal'];
const MIN_CATEGORIES = 2;
const MAX_CATEGORIES = 5;
// How far a connector end may stop from the tile or container it points at.
const ENDPOINT_REACH = 16;
// Average glyph widths for sans text: 14px medium and 12px regular, measured on common UI fonts.
const CHAR_WIDTH = {12: 6.6, 14: 7.6};
const TEXT_CLASS_SIZE = {t: 14, th: 14, ts: 12};
const MAX_BOTTOM_SLACK = 48;
const SKIP_PARENTS = new Set(['defs', 'symbol', 'marker', 'foreignObject', 'clipPath', 'pattern']);
const VOID = new Set(['meta', 'link', 'br', 'img', 'input', 'hr', 'source', 'col', 'area', 'base', 'wbr']);
const RAW = new Set(['style', 'script']);

// Tabler outline icons the skill has checked render (references/icons.md). Others only warn.
const TABLER_ICONS = new Set([
  'ti-user', 'ti-users', 'ti-browser', 'ti-device-mobile', 'ti-device-desktop', 'ti-server',
  'ti-braces', 'ti-lambda', 'ti-box', 'ti-cpu', 'ti-clock', 'ti-stack-2', 'ti-database',
  'ti-bucket', 'ti-bolt', 'ti-lock', 'ti-key', 'ti-mail', 'ti-message', 'ti-world',
  'ti-arrows-split-2', 'ti-shield', 'ti-credit-card', 'ti-chart-line', 'ti-cloud',
  'ti-git-branch', 'ti-search', 'ti-file', 'ti-bell', 'ti-route', 'ti-shopping-cart',
]);

// ---------- parsing ----------

function parseAttrs(text) {
  const attrs = {};
  const re = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let m;
  while ((m = re.exec(text))) {
    attrs[m[1]] = m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4] !== undefined ? m[4] : '';
  }
  return attrs;
}

function decode(text) {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, '&');
}

// A small tolerant parser: enough for the pages this skill writes, not a general HTML parser.
function parse(html) {
  const root = {name: '#root', attrs: {}, children: [], parent: null, text: '', line: 1};
  let current = root;
  const tagRe = /<!--[\s\S]*?-->|<!DOCTYPE[^>]*>|<(\/?)([a-zA-Z][\w:-]*)((?:\s+[^\s=/>]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>/gi;
  let last = 0;
  let m;
  const lineAt = index => html.slice(0, index).split('\n').length;
  while ((m = tagRe.exec(html))) {
    if (m.index > last) {
      current.text += html.slice(last, m.index);
    }
    last = tagRe.lastIndex;
    if (!m[2]) {
      continue;
    }
    const closing = m[1] === '/';
    const name = m[2];
    if (closing) {
      let node = current;
      while (node !== root && node.name !== name) {
        node = node.parent;
      }
      if (node !== root) {
        current = node.parent;
      }
      continue;
    }
    const node = {name, attrs: parseAttrs(m[3] || ''), children: [], parent: current, text: '', line: lineAt(m.index)};
    current.children.push(node);
    if (RAW.has(name.toLowerCase())) {
      const end = html.toLowerCase().indexOf(`</${name.toLowerCase()}`, last);
      const stop = end < 0 ? html.length : end;
      node.text = html.slice(last, stop);
      const close = html.indexOf('>', stop);
      tagRe.lastIndex = close < 0 ? html.length : close + 1;
      last = tagRe.lastIndex;
      continue;
    }
    if (m[4] === '/' || VOID.has(name.toLowerCase())) {
      continue;
    }
    current = node;
  }
  return root;
}

function walk(node, fn, ancestors = []) {
  node.children.forEach(child => {
    fn(child, ancestors);
    walk(child, fn, ancestors.concat(child));
  });
}

function all(node, test) {
  const found = [];
  walk(node, (n, ancestors) => {
    if (test(n, ancestors)) {
      found.push(n);
    }
  });
  return found;
}

function classes(node) {
  return (node.attrs.class || '').split(/\s+/).filter(Boolean);
}

function hasClass(node, name) {
  return classes(node).includes(name);
}

function textOf(node) {
  return decode(node.text + node.children.map(textOf).join('')).replace(/\s+/g, ' ').trim();
}

function num(value) {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

// ---------- geometry ----------

function box(x, y, w, h) {
  return {x, y, w, h, right: x + w, bottom: y + h};
}

function rectBox(node) {
  return box(num(node.attrs.x), num(node.attrs.y), num(node.attrs.width), num(node.attrs.height));
}

function textSize(node) {
  for (const c of classes(node)) {
    if (TEXT_CLASS_SIZE[c]) {
      return TEXT_CLASS_SIZE[c];
    }
  }
  return num(node.attrs['font-size']) || 14;
}

// The estimated box a single-line <text> covers.
function textBox(node) {
  const size = textSize(node);
  const label = textOf(node);
  const width = label.length * (CHAR_WIDTH[size] || size * 0.55);
  const x = num(node.attrs.x);
  const y = num(node.attrs.y);
  const anchor = node.attrs['text-anchor'] || 'start';
  const left = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
  const central = /central|middle/.test(node.attrs['dominant-baseline'] || '');
  const top = central ? y - size * 0.55 : y - size * 0.8;
  const bottom = central ? y + size * 0.55 : y + size * 0.25;
  return box(left, top, width, bottom - top);
}

function overlaps(a, b, pad = 0) {
  return a.x < b.right + pad && b.x < a.right + pad && a.y < b.bottom + pad && b.y < a.bottom + pad;
}

function contains(outer, inner) {
  return inner.x >= outer.x && inner.right <= outer.right && inner.y >= outer.y && inner.bottom <= outer.bottom;
}

function straddles(outer, inner) {
  return overlaps(outer, inner) && !contains(outer, inner) && !contains(inner, outer);
}

// Points of a path made only of M, L, H and V commands (absolute or relative).
function pathPoints(d) {
  const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g) || [];
  const points = [];
  let cmd = null;
  let x = 0;
  let y = 0;
  let i = 0;
  const next = () => parseFloat(tokens[i++]);
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) {
      cmd = tokens[i++];
    }
    if (!cmd || !/^[MLHVmlhv]$/.test(cmd)) {
      return {error: `uses the "${cmd}" command; use only M, L, H and V so every segment is straight`};
    }
    if (cmd === 'M' || cmd === 'L') {
      x = next();
      y = next();
    } else if (cmd === 'm' || cmd === 'l') {
      x += next();
      y += next();
    } else if (cmd === 'H') {
      x = next();
    } else if (cmd === 'h') {
      x += next();
    } else if (cmd === 'V') {
      y = next();
    } else if (cmd === 'v') {
      y += next();
    }
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      return {error: 'has a number the checker cannot read'};
    }
    if ((cmd === 'M' || cmd === 'm') && points.length > 0) {
      return {error: 'has a second M; draw one connector per <path>'};
    }
    points.push({x, y});
    if (cmd === 'M') {
      cmd = 'L';
    } else if (cmd === 'm') {
      cmd = 'l';
    }
  }
  return {points};
}

function connectorPoints(node) {
  if (node.name === 'line') {
    return {points: [
      {x: num(node.attrs.x1), y: num(node.attrs.y1)},
      {x: num(node.attrs.x2), y: num(node.attrs.y2)},
    ]};
  }
  if (node.name === 'polyline') {
    const nums = (node.attrs.points || '').match(/-?\d*\.?\d+/g) || [];
    const points = [];
    for (let i = 0; i + 1 < nums.length; i += 2) {
      points.push({x: parseFloat(nums[i]), y: parseFloat(nums[i + 1])});
    }
    return {points};
  }
  return pathPoints(node.attrs.d || '');
}

function segments(points) {
  const segs = [];
  for (let i = 0; i + 1 < points.length; i++) {
    segs.push([points[i], points[i + 1]]);
  }
  return segs;
}

// True when a straight segment passes through the inside of a box (touching an edge does not count).
function segmentHitsBox(a, b, target, shrink) {
  const inner = box(target.x + shrink, target.y + shrink, target.w - 2 * shrink, target.h - 2 * shrink);
  if (inner.w <= 0 || inner.h <= 0) {
    return false;
  }
  const minX = Math.min(a.x, b.x);
  const maxX = Math.max(a.x, b.x);
  const minY = Math.min(a.y, b.y);
  const maxY = Math.max(a.y, b.y);
  if (maxX <= inner.x || minX >= inner.right || maxY <= inner.y || minY >= inner.bottom) {
    return false;
  }
  if (a.y === b.y) {
    return a.y > inner.y && a.y < inner.bottom;
  }
  if (a.x === b.x) {
    return a.x > inner.x && a.x < inner.right;
  }
  // Diagonal segments are refused earlier; treat a leftover one as hitting when the boxes meet.
  return true;
}

function distanceToBox(p, b) {
  const dx = Math.max(b.x - p.x, 0, p.x - b.right);
  const dy = Math.max(b.y - p.y, 0, p.y - b.bottom);
  if (dx === 0 && dy === 0) {
    return Math.min(p.x - b.x, b.right - p.x, p.y - b.y, b.bottom - p.y);
  }
  return Math.hypot(dx, dy);
}

function strictlyInside(p, b) {
  return p.x > b.x && p.x < b.right && p.y > b.y && p.y < b.bottom;
}

// ---------- checks ----------

function colourOf(node) {
  const token = classes(node).find(c => /^c-[a-z]+$/.test(c));
  if (token) {
    return token;
  }
  const styled = [node].concat(all(node, () => true)).find(n => /#[0-9a-fA-F]{3,8}\b/.test(n.attrs.style || ''));
  if (styled) {
    return styled.attrs.style.match(/#[0-9a-fA-F]{3,8}\b/)[0].toUpperCase();
  }
  return null;
}

function cssFontChecks(css, where, errors) {
  const ruleRe = /([^{}]+)\{([^}]*)\}/g;
  let m;
  while ((m = ruleRe.exec(css))) {
    const selector = m[1].trim();
    if (/\.ti\b/.test(selector) || /@media/.test(selector)) {
      continue;
    }
    declarationFontChecks(m[2], `${where} rule "${selector.replace(/\s+/g, ' ')}"`, errors);
  }
}

function declarationFontChecks(declarations, where, errors) {
  declarations.split(';').forEach(decl => {
    const [prop, ...rest] = decl.split(':');
    if (!prop || rest.length === 0) {
      return;
    }
    const name = prop.trim().toLowerCase();
    const value = rest.join(':').trim();
    if (name === 'font-size' || name === 'font') {
      const size = value.match(/(\d+(?:\.\d+)?)px/);
      if (name === 'font-size' && !size) {
        errors.push(`${where}: font-size "${value}" is not in px; use 12px or 14px`);
      } else if (size && !FONT_SIZES.includes(Number(size[1]))) {
        errors.push(`${where}: font size ${size[1]}px; text is 12px or 14px only`);
      }
    }
    if (name === 'font-weight' && !FONT_WEIGHTS.includes(value)) {
      errors.push(`${where}: font-weight ${value}; use 400 or 500`);
    }
  });
}

// Ids that tie labels, connectors and cases to tiles, and the cases of an interactive diagram.
function checkInteractive({doc, svg, tiles, containers, connectors, errors, facts}) {
  const ids = new Map();
  all(svg, n => n.attrs.id !== undefined).forEach(n => {
    if (ids.has(n.attrs.id)) {
      errors.push(`line ${n.line}: id "${n.attrs.id}" is used twice`);
    }
    ids.set(n.attrs.id, n);
  });
  const boxById = new Map();
  tiles.forEach(t => {
    if (t.node.attrs.id) {
      boxById.set(t.node.attrs.id, t.box);
    }
  });
  containers.forEach(k => {
    if (k.node.attrs.id) {
      boxById.set(k.node.attrs.id, k.box);
    }
  });
  const connById = new Map();
  connectors.forEach(c => {
    if (c.node.attrs.id) {
      connById.set(c.node.attrs.id, c);
    }
    [['data-from', c.points[0]], ['data-to', c.points[c.points.length - 1]]].forEach(([attr, point]) => {
      const ref = c.node.attrs[attr];
      if (ref === undefined) {
        return;
      }
      const target = boxById.get(ref);
      if (!target) {
        errors.push(`line ${c.node.line}: ${attr}="${ref}" is not the id of a tile or container`);
      } else if (distanceToBox(point, target) > ENDPOINT_REACH) {
        errors.push(`line ${c.node.line}: ${attr}="${ref}" but the connector ${attr === 'data-from' ? 'starts' : 'ends'} at (${point.x},${point.y}), away from it`);
      }
    });
  });
  all(svg, n => n.attrs['data-for'] !== undefined).forEach(n => {
    if (!ids.has(n.attrs['data-for'])) {
      errors.push(`line ${n.line}: data-for="${n.attrs['data-for']}" is not an id in the diagram`);
    }
  });

  const dataNodes = all(doc, n => n.name === 'script' && hasClass(n, 'diagram-cases'));
  const runtimeFile = path.join(__dirname, '..', 'assets', 'interactive-runtime.js');
  const runtime = fs.existsSync(runtimeFile) ? fs.readFileSync(runtimeFile, 'utf8').trim() : null;
  const runtimeNodes = all(doc, n => n.name === 'script' && !hasClass(n, 'diagram-cases') && n.text.includes("querySelector('script.diagram-cases')"));
  const controls = all(doc, n => hasClass(n, 'diagram-controls'));
  if (dataNodes.length === 0) {
    if (runtimeNodes.length > 0 || controls.length > 0) {
      errors.push('the interactive runtime or controls are here but there is no <script type="application/json" class="diagram-cases">');
    }
    return;
  }
  facts.interactive = true;
  if (dataNodes.length > 1) {
    errors.push('more than one diagram-cases block; put every case in one');
  }
  const dataNode = dataNodes[0];
  if (dataNode.attrs.type !== 'application/json') {
    errors.push(`line ${dataNode.line}: the cases block needs type="application/json"`);
  }
  if (controls.length !== 1) {
    errors.push('an interactive diagram needs exactly one empty <div class="diagram-controls"></div>');
  }
  if (runtimeNodes.length !== 1) {
    errors.push('an interactive diagram needs one <script> holding assets/interactive-runtime.js');
  } else {
    if (runtime !== null && runtimeNodes[0].text.trim() !== runtime) {
      errors.push(`line ${runtimeNodes[0].line}: the runtime script differs from assets/interactive-runtime.js; copy it unchanged`);
    }
    if (runtimeNodes[0].line < dataNode.line || (controls[0] && runtimeNodes[0].line < controls[0].line)) {
      errors.push(`line ${runtimeNodes[0].line}: the runtime script must come after the controls and the cases block`);
    }
  }

  let data;
  try {
    data = JSON.parse(dataNode.text);
  } catch (err) {
    errors.push(`line ${dataNode.line}: the cases block is not valid JSON (${err.message})`);
    return;
  }
  const cases = data && Array.isArray(data.cases) ? data.cases : null;
  if (!cases || cases.length === 0) {
    errors.push(`line ${dataNode.line}: the cases block needs {"cases": [ ... ]} with at least one case`);
    return;
  }
  facts.cases = cases.length;
  const caseIds = new Set();
  cases.forEach((item, index) => {
    const name = `case ${index + 1}${item && item.title ? ` "${item.title}"` : ''}`;
    if (!item || typeof item !== 'object') {
      errors.push(`${name} is not an object`);
      return;
    }
    Object.keys(item).filter(k => !['id', 'title', 'steps'].includes(k)).forEach(k => {
      errors.push(`${name}: unknown field "${k}"; a case has id, title and steps`);
    });
    if (typeof item.id !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(item.id)) {
      errors.push(`${name}: id must be lower case letters, digits and dashes`);
    } else if (caseIds.has(item.id)) {
      errors.push(`${name}: id "${item.id}" is used twice`);
    } else {
      caseIds.add(item.id);
    }
    if (typeof item.title !== 'string' || !item.title.trim()) {
      errors.push(`${name}: needs a title`);
    } else if (item.title.length > 48) {
      errors.push(`${name}: the title is ${item.title.length} characters; keep it under 48, it is a button`);
    }
    if (!Array.isArray(item.steps) || item.steps.length === 0) {
      errors.push(`${name}: needs at least one step`);
      return;
    }
    const reached = new Set();
    item.steps.forEach((step, i) => {
      const where = `${name} step ${i + 1}`;
      if (!step || typeof step !== 'object') {
        errors.push(`${where} is not an object`);
        return;
      }
      Object.keys(step).filter(k => !['conn', 'caption', 'error'].includes(k)).forEach(k => {
        errors.push(`${where}: unknown field "${k}"; a step has conn, caption and optional error`);
      });
      if (typeof step.caption !== 'string' || !step.caption.trim()) {
        errors.push(`${where}: needs a caption`);
      } else if (step.caption.length > 160) {
        errors.push(`${where}: the caption is ${step.caption.length} characters; keep it under 160`);
      }
      if (step.error !== undefined && step.error !== true) {
        errors.push(`${where}: error is either true or left out`);
      }
      if (step.error && i !== item.steps.length - 1) {
        errors.push(`${where}: an error step stops the path, so it must be the last step; a different outcome is its own case`);
      }
      const conn = connById.get(step.conn);
      if (!conn) {
        errors.push(`${where}: conn "${step.conn}" is not the id of a connector`);
        return;
      }
      const from = conn.node.attrs['data-from'];
      const to = conn.node.attrs['data-to'];
      if (!from || !to) {
        errors.push(`${where}: connector "${step.conn}" needs data-from and data-to`);
        return;
      }
      if (i > 0 && !reached.has(from)) {
        errors.push(`${where}: starts at "${from}", which no earlier step of the case reached; a case runs end to end along the arrows`);
      }
      reached.add(from);
      reached.add(to);
    });
  });
}

function validate(html, file) {
  const errors = [];
  const warnings = [];
  const facts = {};

  if (html.includes(EM_DASH)) {
    const line = html.slice(0, html.indexOf(EM_DASH)).split('\n').length;
    errors.push(`line ${line}: em-dash character; use a comma, colon or period`);
  }

  const mode = /<html[\s>]|<!DOCTYPE/i.test(html) ? 'file' : 'widget';
  facts.mode = mode;
  const doc = parse(html);

  const svgs = all(doc, n => n.name === 'svg');
  if (svgs.length !== 1) {
    errors.push(`found ${svgs.length} <svg> elements; a diagram is exactly one <svg> (icons live in its <defs>)`);
    return {errors, warnings, facts};
  }
  const svg = svgs[0];

  // viewBox and accessibility
  const vb = (svg.attrs.viewBox || '').trim().split(/[\s,]+/).map(Number);
  const allowed = mode === 'widget' ? WIDGET_WIDTHS : FILE_WIDTHS;
  if (vb.length !== 4 || vb.some(n => !Number.isFinite(n))) {
    errors.push('<svg> has no viewBox="0 0 W H"');
    return {errors, warnings, facts};
  }
  const [vx, vy, W, H] = vb;
  if (vx !== 0 || vy !== 0) {
    errors.push(`viewBox starts at ${vx},${vy}; start it at 0 0`);
  }
  if (!allowed.includes(W)) {
    errors.push(`viewBox width ${W}; ${mode} mode uses ${allowed.join(' or ')} so 12px and 14px text render at their real size`);
  }
  if (svg.attrs.width !== '100%') {
    errors.push('<svg> needs width="100%" so it scales with its container');
  }
  if (svg.attrs.role !== 'img' || !svg.children.some(c => c.name === 'title') || !svg.children.some(c => c.name === 'desc')) {
    errors.push('<svg> needs role="img" with <title> and <desc> children for screen readers');
  }

  // Elements that are drawn (not inside defs, symbols, markers or foreignObject)
  const drawn = all(svg, (n, ancestors) => !ancestors.some(a => SKIP_PARENTS.has(a.name)) && !SKIP_PARENTS.has(n.name));
  drawn.filter(n => n.attrs.transform !== undefined).forEach(n => {
    errors.push(`line ${n.line}: <${n.name}> has a transform; use absolute coordinates so the overlap check can follow them`);
  });

  // Fonts
  all(doc, n => n.name === 'style').forEach(n => cssFontChecks(n.text, `line ${n.line} <style>`, errors));
  all(doc, n => n.attrs.style !== undefined).forEach(n => {
    if (n.name === 'i' && hasClass(n, 'ti')) {
      return;
    }
    declarationFontChecks(n.attrs.style, `line ${n.line} <${n.name} style>`, errors);
  });
  all(svg, n => n.attrs['font-size'] !== undefined).forEach(n => {
    if (!FONT_SIZES.includes(num(n.attrs['font-size']))) {
      errors.push(`line ${n.line}: font-size="${n.attrs['font-size']}"; text is 12px or 14px only`);
    }
  });

  // Text
  const texts = drawn.filter(n => n.name === 'text');
  texts.forEach(n => {
    if (!classes(n).some(c => TEXT_CLASS_SIZE[c])) {
      errors.push(`line ${n.line}: <text> "${textOf(n)}" needs class t, ts or th`);
    }
    if (n.children.some(c => c.name === 'tspan')) {
      errors.push(`line ${n.line}: <text> uses <tspan>; write one <text> per line so the overlap check can see each line`);
    }
    if (!textOf(n)) {
      errors.push(`line ${n.line}: empty <text>`);
    }
    const words = textOf(n).split(' ').filter(w => /^[A-Za-z]/.test(w));
    if (words.length >= 2 && words.slice(1).every(w => /^[A-Z][a-z]/.test(w))) {
      warnings.push(`line ${n.line}: "${textOf(n)}" looks like Title Case; labels use sentence case`);
    }
  });
  const textBoxes = texts.map(n => ({node: n, box: textBox(n), label: textOf(n)}));

  // Markers
  const markerIds = new Set(all(svg, n => n.name === 'marker' && n.attrs.id).map(n => n.attrs.id));
  const symbolIds = new Set(all(svg, n => (n.name === 'symbol' || n.name === 'g') && n.attrs.id).map(n => n.attrs.id));

  // Tiles
  const tiles = [];
  all(svg, (n, ancestors) => hasClass(n, 'tile') && !ancestors.some(a => a.name === 'defs')).forEach(n => {
    let shape = n;
    if (n.name === 'g') {
      shape = all(n, c => c.name === 'rect')[0];
      if (!shape) {
        errors.push(`line ${n.line}: tile group has no <rect>`);
        return;
      }
    } else if (n.name !== 'foreignObject' && n.name !== 'rect') {
      errors.push(`line ${n.line}: class "tile" belongs on a <g> (file mode) or a <foreignObject> (widget mode)`);
      return;
    }
    const b = rectBox(shape);
    const cat = n.attrs['data-cat'];
    if (!cat) {
      errors.push(`line ${n.line}: tile has no data-cat; every tile names its category`);
    }
    if (b.w < 32 || b.h < 32) {
      errors.push(`line ${n.line}: tile is ${b.w}x${b.h}; tiles are 40x40`);
    }
    const uses = all(n, c => c.name === 'use');
    const icons = all(n, c => c.name === 'i' && hasClass(c, 'ti'));
    if (n.name === 'foreignObject') {
      if (icons.length === 0) {
        errors.push(`line ${n.line}: widget tile has no <i class="ti ti-..."> icon`);
      }
      icons.forEach(i => {
        const name = classes(i).find(c => c.startsWith('ti-'));
        if (name && name.endsWith('-filled')) {
          errors.push(`line ${i.line}: ${name} is a filled icon; use the outline icon`);
        } else if (name && !TABLER_ICONS.has(name)) {
          warnings.push(`line ${i.line}: ${name} is not in references/icons.md; check it renders before keeping it`);
        }
      });
    } else {
      if (uses.length === 0 && icons.length === 0) {
        errors.push(`line ${n.line}: tile has no icon (<use href="#i-...">)`);
      }
      uses.forEach(u => {
        const ref = (u.attrs.href || u.attrs['xlink:href'] || '').replace(/^#/, '');
        if (!symbolIds.has(ref)) {
          errors.push(`line ${u.line}: <use> points at #${ref}, which is not a <symbol> in this diagram`);
        }
      });
    }
    tiles.push({node: n, box: b, cat, future: hasClass(n, 'future'), colour: colourOf(n)});
  });
  facts.tiles = tiles.length;
  if (tiles.length === 0) {
    errors.push('no tiles found (elements with class "tile")');
  }

  // Containers
  const containers = drawn.filter(n => n.name === 'rect' && hasClass(n, 'container')).map(n => ({node: n, box: rectBox(n)}));
  containers.forEach(c => {
    if (!c.node.attrs['stroke-dasharray']) {
      errors.push(`line ${c.node.line}: container needs stroke-dasharray (containers are dashed)`);
    }
    if (c.node.attrs.fill !== 'none') {
      errors.push(`line ${c.node.line}: container needs fill="none"`);
    }
    const titles = textBoxes.filter(t => hasClass(t.node, 'container-title') && contains(c.box, t.box));
    if (titles.length === 0) {
      errors.push(`line ${c.node.line}: container has no <text class="th container-title"> inside it`);
    }
  });
  for (let i = 0; i < containers.length; i++) {
    for (let j = i + 1; j < containers.length; j++) {
      if (straddles(containers[i].box, containers[j].box)) {
        errors.push(`lines ${containers[i].node.line} and ${containers[j].node.line}: containers overlap without one holding the other`);
      }
    }
  }

  // Legend and categories
  const legendItems = all(doc, n => hasClass(n, 'legend-item'));
  if (legendItems.length === 0) {
    errors.push('no legend: add a row of <span class="legend-item" data-cat="..."> under the diagram');
  }
  const categories = [...new Set(tiles.map(t => t.cat).filter(Boolean))];
  facts.categories = categories.length;
  if (categories.length < MIN_CATEGORIES || categories.length > MAX_CATEGORIES) {
    errors.push(`${categories.length} tile categories (${categories.join(', ')}); use ${MIN_CATEGORIES} to ${MAX_CATEGORIES}`);
  }
  const legendCats = new Map();
  legendItems.forEach(item => {
    const label = textOf(item);
    if (!label) {
      errors.push(`line ${item.line}: legend item has no text`);
    }
    const swatch = all(item, c => hasClass(c, 'legend-swatch'))[0];
    if (!swatch) {
      errors.push(`line ${item.line}: legend item "${label}" has no legend-swatch`);
    }
    if (item.attrs['data-style'] === 'future') {
      legendCats.set('#future', {item, colour: null});
      return;
    }
    const cat = item.attrs['data-cat'];
    if (!cat) {
      errors.push(`line ${item.line}: legend item "${label}" needs data-cat (or data-style="future")`);
      return;
    }
    legendCats.set(cat, {item, colour: swatch ? colourOf(swatch) : null});
  });
  categories.forEach(cat => {
    if (!legendCats.has(cat)) {
      errors.push(`category "${cat}" is used by a tile but missing from the legend`);
    }
  });
  [...legendCats.keys()].filter(cat => cat !== '#future').forEach(cat => {
    if (!categories.includes(cat)) {
      errors.push(`legend lists "${cat}", which no tile uses`);
    }
  });
  if (tiles.some(t => t.future) && !legendCats.has('#future')) {
    errors.push('a tile is marked future but the legend has no data-style="future" item');
  }
  if (!tiles.some(t => t.future) && legendCats.has('#future')) {
    errors.push('the legend has a future item but no tile is marked future');
  }
  const colourByCat = new Map();
  tiles.forEach(t => {
    if (!t.cat) {
      return;
    }
    if (!t.colour) {
      errors.push(`line ${t.node.line}: tile has no colour (a c-<colour> class or a #hex in its style)`);
      return;
    }
    if (colourByCat.has(t.cat) && colourByCat.get(t.cat) !== t.colour) {
      errors.push(`line ${t.node.line}: category "${t.cat}" uses ${t.colour} here and ${colourByCat.get(t.cat)} elsewhere`);
    }
    colourByCat.set(t.cat, t.colour);
  });
  colourByCat.forEach((colour, cat) => {
    const entry = legendCats.get(cat);
    if (entry && entry.colour && entry.colour !== colour) {
      errors.push(`legend swatch for "${cat}" is ${entry.colour} but its tiles are ${colour}`);
    }
  });
  const seenColours = new Map();
  colourByCat.forEach((colour, cat) => {
    if (seenColours.has(colour)) {
      errors.push(`categories "${seenColours.get(colour)}" and "${cat}" share the colour ${colour}; the legend cannot tell them apart`);
    }
    seenColours.set(colour, cat);
  });

  // Connectors
  const connectors = [];
  drawn.filter(n => ['path', 'polyline', 'line'].includes(n.name)).forEach(n => {
    if (n.name !== 'line' && n.attrs.fill !== 'none') {
      errors.push(`line ${n.line}: connector <${n.name}> needs fill="none"`);
    }
    if (!n.attrs['stroke-dasharray']) {
      errors.push(`line ${n.line}: connector needs stroke-dasharray (arrows are dotted)`);
    }
    const refs = [n.attrs['marker-end'], n.attrs['marker-start']].filter(Boolean);
    if (refs.length === 0) {
      errors.push(`line ${n.line}: connector has no marker-end arrow head`);
    }
    refs.forEach(ref => {
      const id = (ref.match(/url\(#([^)]+)\)/) || [])[1];
      if (!markerIds.has(id)) {
        errors.push(`line ${n.line}: ${ref} is not a <marker> in this diagram`);
      }
    });
    const parsed = connectorPoints(n);
    if (parsed.error) {
      errors.push(`line ${n.line}: connector ${parsed.error}`);
      return;
    }
    if (parsed.points.length < 2) {
      errors.push(`line ${n.line}: connector has fewer than two points`);
      return;
    }
    const segs = segments(parsed.points);
    if (segs.some(([a, b]) => a.x !== b.x && a.y !== b.y)) {
      errors.push(`line ${n.line}: connector has a diagonal segment; route it with horizontal and vertical segments (L-shaped bends)`);
      return;
    }
    connectors.push({node: n, points: parsed.points, segs});
  });
  facts.connectors = connectors.length;

  connectors.forEach(c => {
    const line = c.node.line;
    const ends = [c.points[0], c.points[c.points.length - 1]];
    ends.forEach((p, i) => {
      const which = i === 0 ? 'start' : 'end';
      tiles.forEach(t => {
        if (strictlyInside(p, t.box)) {
          errors.push(`line ${line}: connector ${which} (${p.x},${p.y}) is inside a tile; stop it at the tile edge`);
        }
      });
      const near = tiles.some(t => distanceToBox(p, t.box) <= ENDPOINT_REACH && !strictlyInside(p, t.box))
        || containers.some(k => distanceToBox(p, k.box) <= ENDPOINT_REACH);
      if (!near) {
        errors.push(`line ${line}: connector ${which} (${p.x},${p.y}) is not within ${ENDPOINT_REACH}px of a tile or container edge`);
      }
    });
    c.segs.forEach(([a, b]) => {
      tiles.forEach(t => {
        if (segmentHitsBox(a, b, t.box, 0.5)) {
          errors.push(`line ${line}: connector segment (${a.x},${a.y})-(${b.x},${b.y}) crosses tile at ${t.box.x},${t.box.y}`);
        }
      });
      textBoxes.forEach(t => {
        if (segmentHitsBox(a, b, box(t.box.x - 1, t.box.y - 1, t.box.w + 2, t.box.h + 2), 0)) {
          errors.push(`line ${line}: connector segment (${a.x},${a.y})-(${b.x},${b.y}) crosses the label "${t.label}"`);
        }
      });
      [a, b].forEach(p => {
        if (p.x < 0 || p.x > W || p.y < 0 || p.y > H) {
          errors.push(`line ${line}: connector point (${p.x},${p.y}) is outside the viewBox`);
        }
      });
    });
  });

  // Connectors drawn on top of each other read as one line.
  for (let i = 0; i < connectors.length; i++) {
    for (let j = i + 1; j < connectors.length; j++) {
      const shared = connectors[i].segs.some(([a, b]) => connectors[j].segs.some(([c, d]) => {
        if (a.y === b.y && c.y === d.y && a.y === c.y) {
          return Math.min(Math.max(a.x, b.x), Math.max(c.x, d.x)) - Math.max(Math.min(a.x, b.x), Math.min(c.x, d.x)) > 4;
        }
        if (a.x === b.x && c.x === d.x && a.x === c.x) {
          return Math.min(Math.max(a.y, b.y), Math.max(c.y, d.y)) - Math.max(Math.min(a.y, b.y), Math.min(c.y, d.y)) > 4;
        }
        return false;
      }));
      if (shared) {
        warnings.push(`lines ${connectors[i].node.line} and ${connectors[j].node.line}: two connectors share a stretch of line; give each its own path unless the shared trunk is meant`);
      }
    }
  }

  checkInteractive({doc, svg, tiles, containers, connectors, errors, facts});

  // Labels, tiles and containers against each other
  for (let i = 0; i < textBoxes.length; i++) {
    for (let j = i + 1; j < textBoxes.length; j++) {
      if (overlaps(textBoxes[i].box, textBoxes[j].box)) {
        errors.push(`labels "${textBoxes[i].label}" and "${textBoxes[j].label}" overlap`);
      }
    }
    tiles.forEach(t => {
      if (overlaps(textBoxes[i].box, t.box)) {
        errors.push(`label "${textBoxes[i].label}" overlaps the tile at ${t.box.x},${t.box.y}`);
      }
    });
    containers.forEach(k => {
      if (straddles(k.box, textBoxes[i].box)) {
        errors.push(`label "${textBoxes[i].label}" crosses the dashed border of a container`);
      }
    });
  }
  for (let i = 0; i < tiles.length; i++) {
    for (let j = i + 1; j < tiles.length; j++) {
      if (overlaps(tiles[i].box, tiles[j].box)) {
        errors.push(`tiles at ${tiles[i].box.x},${tiles[i].box.y} and ${tiles[j].box.x},${tiles[j].box.y} overlap`);
      }
    }
    containers.forEach(k => {
      if (straddles(k.box, tiles[i].box)) {
        errors.push(`tile at ${tiles[i].box.x},${tiles[i].box.y} crosses the dashed border of a container`);
      }
    });
  }

  // Everything inside the viewBox, and no large empty band at the bottom
  let maxBottom = 0;
  const checkBounds = (b, what) => {
    if (b.x < 0 || b.y < 0 || b.right > W || b.bottom > H) {
      errors.push(`${what} reaches outside the viewBox (0 0 ${W} ${H})`);
    }
    maxBottom = Math.max(maxBottom, b.bottom);
  };
  tiles.forEach(t => checkBounds(t.box, `tile at ${t.box.x},${t.box.y}`));
  containers.forEach(k => checkBounds(k.box, `container at line ${k.node.line}`));
  textBoxes.forEach(t => checkBounds(t.box, `label "${t.label}"`));
  connectors.forEach(c => c.points.forEach(p => {
    maxBottom = Math.max(maxBottom, p.y);
  }));
  if (H - maxBottom > MAX_BOTTOM_SLACK) {
    warnings.push(`the viewBox is ${Math.round(H - maxBottom)}px taller than the drawing; set H to about ${Math.ceil(maxBottom + 40)}`);
  }

  return {errors, warnings, facts};
}

function main(argv) {
  const files = argv.filter(a => !a.startsWith('--'));
  if (files.length === 0) {
    console.error('Usage: node scripts/validate_diagram.js <diagram.html> [<more.html> ...]');
    return 2;
  }
  let failed = false;
  files.forEach(file => {
    let html;
    try {
      html = fs.readFileSync(file, 'utf8');
    } catch (err) {
      console.error(`FAIL ${file}`);
      console.error(`- cannot read the file: ${err.message}`);
      failed = true;
      return;
    }
    const {errors, warnings, facts} = validate(html, file);
    const relative = path.relative(process.cwd(), path.resolve(file));
    const name = relative && !relative.startsWith('..') ? relative : path.resolve(file);
    if (errors.length > 0) {
      failed = true;
      console.error(`FAIL ${name}`);
      errors.forEach(e => console.error(`- ${e}`));
      warnings.forEach(w => console.error(`- warning: ${w}`));
      return;
    }
    const note = warnings.length ? `, ${warnings.length} warning(s)` : '';
    const cases = facts.interactive ? `, interactive with ${facts.cases} case(s)` : '';
    console.log(`OK ${name} (${facts.mode} mode, ${facts.tiles} tiles, ${facts.connectors} connectors, ${facts.categories} categories${cases}${note})`);
    warnings.forEach(w => console.log(`- warning: ${w}`));
  });
  return failed ? 1 : 0;
}

if (require.main === module) {
  process.exitCode = main(process.argv.slice(2));
}

module.exports = {validate, parse, textBox, pathPoints, TABLER_ICONS};
