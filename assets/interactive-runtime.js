(function () {
  var dataNode = document.querySelector('script.diagram-cases');
  var svg = document.querySelector('svg[role="img"]');
  var controls = document.querySelector('.diagram-controls');
  if (!dataNode || !svg || !controls) {
    return;
  }
  var cases = JSON.parse(dataNode.textContent).cases;
  var NS = 'http://www.w3.org/2000/svg';
  var reduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var state = {c: -1, s: -1, playing: false, timer: 0, frame: 0};

  var style = document.createElement('style');
  style.textContent = [
    '.dg-dim .tile, .dg-dim .conn, .dg-dim .conn-label, .dg-dim [data-for] { opacity: 0.2; transition: opacity 0.25s; }',
    '.dg-dim .dg-on { opacity: 1; }',
    '.conn.dg-active { stroke: var(--text-primary); stroke-width: 1.5; }',
    '.conn.dg-error { stroke: #E24B4A; }',
    '.dg-dot { fill: #378ADD; }',
    '.dg-dot.dg-error { fill: #E24B4A; }',
    '.dg-ring { fill: none; stroke: #378ADD; stroke-width: 2; }',
    '.dg-ring.dg-error { stroke: #E24B4A; }',
    '.dg-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 10px; }',
    '.dg-btn { font: inherit; font-size: 12px; line-height: 1.4; padding: 4px 10px; border-radius: 6px; border: 1px solid var(--text-muted); background: transparent; color: var(--text-primary); cursor: pointer; }',
    '.dg-btn[aria-pressed="true"] { border-color: #378ADD; color: #378ADD; }',
    '.dg-btn:disabled { opacity: 0.4; cursor: default; }',
    '.dg-counter { font-size: 12px; color: var(--text-secondary); margin-left: 4px; }',
    '.dg-caption { margin: 8px 0 0; min-height: 21px; font-size: 14px; color: var(--text-primary); }',
    '.dg-caption.dg-caption-error { color: var(--text-danger, #A32D2D); }',
  ].join('\n');
  (document.head || controls).appendChild(style);

  function make(tag, className, text) {
    var node = document.createElement(tag);
    node.className = className;
    if (text) {
      node.textContent = text;
    }
    return node;
  }

  function button(text, className) {
    var node = make('button', 'dg-btn' + (className ? ' ' + className : ''), text);
    node.type = 'button';
    return node;
  }

  var caseRow = make('div', 'dg-row');
  var stepRow = make('div', 'dg-row');
  var caption = make('p', 'dg-caption', 'Pick a case to see it run end to end.');
  caption.setAttribute('aria-live', 'polite');
  var caseButtons = cases.map(function (item, index) {
    var node = button(item.title, 'dg-case');
    node.setAttribute('aria-pressed', 'false');
    node.addEventListener('click', function () {
      start(index);
    });
    caseRow.appendChild(node);
    return node;
  });
  var back = button('Back');
  var play = button('Play');
  var next = button('Next');
  var reset = button('Show all');
  var counter = make('span', 'dg-counter');
  [back, play, next, reset, counter].forEach(function (node) {
    stepRow.appendChild(node);
  });
  controls.appendChild(caseRow);
  controls.appendChild(stepRow);
  controls.appendChild(caption);

  var dot = document.createElementNS(NS, 'circle');
  dot.setAttribute('r', '4.5');
  var ring = document.createElementNS(NS, 'rect');
  ring.setAttribute('rx', '11');

  function byId(id) {
    return id ? document.getElementById(id) : null;
  }

  function steps() {
    return state.c < 0 ? [] : cases[state.c].steps;
  }

  function stopTimers() {
    clearTimeout(state.timer);
    cancelAnimationFrame(state.frame);
  }

  function detach(node) {
    if (node.parentNode) {
      node.parentNode.removeChild(node);
    }
  }

  function clearMarks() {
    svg.classList.remove('dg-dim');
    Array.prototype.forEach.call(svg.querySelectorAll('.dg-on, .dg-active, .dg-error'), function (node) {
      node.classList.remove('dg-on', 'dg-active', 'dg-error');
    });
    detach(dot);
    detach(ring);
  }

  function light(id) {
    var node = byId(id);
    if (node) {
      node.classList.add('dg-on');
    }
    Array.prototype.forEach.call(svg.querySelectorAll('[data-for="' + id + '"]'), function (label) {
      label.classList.add('dg-on');
    });
  }

  function tileBox(tile) {
    var shape = tile.tagName.toLowerCase() === 'g' ? tile.querySelector('rect') : tile;
    return {
      x: Number(shape.getAttribute('x')),
      y: Number(shape.getAttribute('y')),
      w: Number(shape.getAttribute('width')),
      h: Number(shape.getAttribute('height')),
    };
  }

  function arrive(step) {
    var conn = byId(step.conn);
    var tile = byId(conn.getAttribute('data-to'));
    light(conn.getAttribute('data-to'));
    if (tile) {
      var b = tileBox(tile);
      ring.setAttribute('x', b.x - 4);
      ring.setAttribute('y', b.y - 4);
      ring.setAttribute('width', b.w + 8);
      ring.setAttribute('height', b.h + 8);
      ring.setAttribute('class', 'dg-ring' + (step.error ? ' dg-error' : ''));
      svg.appendChild(ring);
    }
  }

  function updateButtons() {
    var list = steps();
    var atEnd = state.s >= list.length - 1 || (list[state.s] && list[state.s].error);
    back.disabled = state.c < 0 || state.s <= 0;
    next.disabled = state.c < 0 || atEnd;
    reset.disabled = state.c < 0;
    play.textContent = state.playing ? 'Pause' : (state.c >= 0 && atEnd ? 'Replay' : 'Play');
    counter.textContent = state.c < 0 ? '' : 'Step ' + (state.s + 1) + ' of ' + list.length;
    caseButtons.forEach(function (node, index) {
      node.setAttribute('aria-pressed', index === state.c ? 'true' : 'false');
    });
  }

  function afterStep() {
    var list = steps();
    if (!state.playing) {
      updateButtons();
      return;
    }
    if (state.s >= list.length - 1 || list[state.s].error) {
      state.playing = false;
      updateButtons();
      return;
    }
    state.timer = setTimeout(function () {
      state.s++;
      render(true);
    }, 700);
  }

  function travel(conn, step) {
    var length = conn.getTotalLength();
    var duration = Math.max(500, Math.min(1400, length * 5));
    var startTime = null;
    dot.setAttribute('class', 'dg-dot' + (step.error ? ' dg-error' : ''));
    svg.appendChild(dot);
    function tick(now) {
      if (startTime === null) {
        startTime = now;
      }
      var k = Math.min(1, (now - startTime) / duration);
      var point = conn.getPointAtLength(length * k);
      dot.setAttribute('cx', point.x);
      dot.setAttribute('cy', point.y);
      if (k < 1) {
        state.frame = requestAnimationFrame(tick);
        return;
      }
      detach(dot);
      arrive(step);
      afterStep();
    }
    state.frame = requestAnimationFrame(tick);
  }

  function render(animate) {
    stopTimers();
    clearMarks();
    var list = steps();
    svg.classList.add('dg-dim');
    for (var i = 0; i <= state.s; i++) {
      var conn = byId(list[i].conn);
      conn.classList.add('dg-on', 'dg-active');
      if (list[i].error) {
        conn.classList.add('dg-error');
      }
      light(conn.id);
      light(conn.getAttribute('data-from'));
      if (i < state.s) {
        light(conn.getAttribute('data-to'));
      }
    }
    var current = list[state.s];
    caption.textContent = (state.s + 1) + '. ' + current.caption;
    caption.className = 'dg-caption' + (current.error ? ' dg-caption-error' : '');
    updateButtons();
    if (animate && !reduced) {
      travel(byId(current.conn), current);
      return;
    }
    arrive(current);
    afterStep();
  }

  function start(index) {
    state.c = index;
    state.s = 0;
    state.playing = true;
    render(true);
  }

  play.addEventListener('click', function () {
    var list = steps();
    if (state.c < 0) {
      start(0);
      return;
    }
    if (state.playing) {
      state.playing = false;
      render(false);
      return;
    }
    state.playing = true;
    if (state.s >= list.length - 1 || list[state.s].error) {
      state.s = 0;
    } else {
      state.s++;
    }
    render(true);
  });

  next.addEventListener('click', function () {
    state.playing = false;
    state.s++;
    render(true);
  });

  back.addEventListener('click', function () {
    state.playing = false;
    state.s--;
    render(false);
  });

  reset.addEventListener('click', function () {
    stopTimers();
    state.c = -1;
    state.s = -1;
    state.playing = false;
    clearMarks();
    caption.textContent = 'Pick a case to see it run end to end.';
    caption.className = 'dg-caption';
    updateButtons();
  });

  document.addEventListener('keydown', function (event) {
    if (state.c < 0 || (event.target && /input|textarea|select/i.test(event.target.tagName))) {
      return;
    }
    if (event.key === 'ArrowRight' && !next.disabled) {
      next.click();
    } else if (event.key === 'ArrowLeft' && !back.disabled) {
      back.click();
    }
  });

  updateButtons();
})();
