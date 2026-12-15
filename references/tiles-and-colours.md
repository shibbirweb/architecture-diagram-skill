# Tiles and colours

A tile's colour says what kind of thing it is, so the reader can find "all the data stores"
without reading a label. That only works with few colours and a legend.

## The two modes at a glance

The templates mark up the same sample, so comparing them shows every difference:

| Part | Widget mode | File mode |
|---|---|---|
| Tile | `<foreignObject class="tile" data-cat>` holding a 40x40 div with `<i class="ti ti-...">` | `<g class="tile c-<colour>" data-cat>` with a `<rect>` and `<use href="#i-...">` |
| Colour | `#hex` in the div style, same `#hex` on the legend swatch | `c-<colour>` class on the tile and on the legend swatch |
| Theme | host CSS variables and `t`, `ts`, `th` classes | the template's own variables, light and dark |

## Categories

Pick 2 to 5 categories by role, not by technology, and keep them for the whole diagram. A
typical set:

| Category | Colour | Hex | Typical tiles |
|---|---|---|---|
| Screens | purple | `#7F77DD` | web apps, admin pages, mobile apps |
| Services | coral | `#D85A30` | APIs, workers, functions, containers |
| Data stores | teal | `#1D9E75` | databases, caches, object storage, search |
| Queues | amber | `#BA7517` | queues, streams, schedulers |
| People and outside services | gray | `#888780` | users, staff, payment or email providers |

Other colours for other roles: blue `#378ADD` (network and routing: DNS, load balancers,
gateways), pink `#D4537E` (shared tooling or security: registries, secrets), green `#639922`
(something that succeeds or is new, used sparingly).

- Same role, same colour, always. Two categories never share a colour.
- Gray for people, pages that are not yours and outside services: it keeps attention on the
  system being described.
- More than five roles: merge the least important into a neighbour ("Queues" into
  "Services"), or split the diagram.
- In a ticket outcome diagram, the category can be the change instead of the role: "New",
  "Changed", "Unchanged" (green, amber, gray).

## Planned or optional pieces

A tile that does not exist yet, or is optional, keeps its category colour but is drawn
dashed: an outlined tile with a coloured icon. Add one legend item for it with
`data-style="future"` and a dashed swatch, labelled "Planned" or "Optional".

- Widget mode: `<foreignObject class="tile future" ...>`, div style starts with
  `border:1.5px dashed #1D9E75;box-sizing:border-box;background:transparent;color:#1D9E75`.
- File mode: `<g class="tile c-teal future" ...>`; the template CSS dashes it.

## The legend

A row under the diagram, one item per category, in the order the eye meets them (left to
right, top to bottom), plus the planned item last.

Widget mode (inline styles, the host provides the variables):

```html
<div class="legend" style="display:flex;flex-wrap:wrap;gap:8px 16px;margin-top:8px;font-size:12px;color:var(--text-secondary)">
  <span class="legend-item" data-cat="service" style="display:inline-flex;align-items:center;gap:6px"><span class="legend-swatch" style="background:#D85A30;width:12px;height:12px;border-radius:3px;box-sizing:border-box"></span>Services</span>
</div>
```

File mode (classes from the template's `<style>`):

```html
<div class="legend">
  <span class="legend-item" data-cat="service"><span class="legend-swatch c-coral"></span>Services</span>
  <span class="legend-item" data-style="future"><span class="legend-swatch future"></span>Planned</span>
</div>
```

The validator checks that every tile category is in the legend, every legend category is used,
each category has one colour and its swatch shows that colour.

## Tile markup

Widget mode:

```html
<foreignObject class="tile" data-cat="service" x="320" y="100" width="40" height="40"><div style="width:40px;height:40px;border-radius:8px;background:#D85A30;color:#ffffff;display:flex;align-items:center;justify-content:center"><i class="ti ti-server" style="font-size:22px" aria-hidden="true"></i></div></foreignObject>
```

File mode:

```html
<g class="tile c-coral" data-cat="service"><rect x="320" y="100" width="40" height="40" rx="8"/><use href="#i-server" x="328" y="108" width="24" height="24"/></g>
```

`data-cat` is a short id you choose (`service`, `data`); the legend text is the readable name.
White icons on these mid-tone fills keep enough contrast in light and dark themes.
