# Layout and routing

Every number here is in viewBox units, which render 1:1 as CSS pixels because the viewBox
width matches the width the diagram is shown at. That is why the width is fixed: a 480 wide
viewBox in a 680 wide container scales 12px text up to 17px.

## Canvas

- Width 680 in widget mode. In file mode 680, or 960 for a wide diagram (several regions side
  by side); the page caps the diagram at that width.
- Keep content between x=40 and x=W-40, and from y=40 down.
- Height H = the lowest point of anything (tile, label bottom, container, arrow) plus 40.
- No negative coordinates and no `transform` attributes: the validator follows absolute
  coordinates only.

## Tiles

- 40x40, `rx="8"`, at least 40px apart (edge to edge) in a row and 50px between rows when
  labels sit underneath.
- Line tiles up on columns and rows. Pick column centres first (for example 100, 240, 340,
  460, 590) and row centres (for example 120, 210, 300), then each tile is at
  `x = centre - 20`, `y = row - 20`.
- The icon sits 8px inside the tile, 24x24.

## Labels

- Under the tile (default): `x = tile x + 20`, `y = tile y + 54`, `text-anchor="middle"`,
  `dominant-baseline="central"`. A second line goes 14px lower.
- Beside the tile, right: `x = tile x + 48`, `y = tile y + 20`, `text-anchor="start"`.
  Left: `x = tile x - 8`, `text-anchor="end"`.
- Use beside labels when an arrow must leave the tile from below (a top-down flow, a
  load balancer feeding app servers). A label under a tile blocks every vertical arrow from
  its bottom edge.
- Estimate widths before placing: 12px text is about 6.6px a character, 14px medium about
  7.6px. "Payment provider" at 12px is about 106px wide, so its centre needs 53px of room
  each side.
- One `<text>` per line; no `<tspan>`. Labels are at most three words. Detail goes in the
  reply.
- Classes: `ts` (12px) for tile labels and arrow labels, `th` (14px, medium) for container
  titles. `t` (14px regular) only when a label must stand out.

## Containers

- `<rect class="container" fill="none" stroke-dasharray="6 4" rx="10">`, one per system,
  repo, region, layer or before and after panel.
- Inside padding at least 20px around tiles and labels. Containers either nest fully or do
  not touch; two containers that partly overlap read as a mistake.
- Title: `<text class="th container-title">` 12px in from the left and 20px down from the top
  edge (`dominant-baseline="central"`). If an arrow has to run through that corner, move the
  title to another corner (`text-anchor="end"`, 12px in from the right) instead of moving the
  arrow.
- Leave a gap of at least 30px between neighbouring containers, so arrow labels have room
  between them.

## Arrows

- `<path class="conn" d="M... H... V..." fill="none" stroke="var(--text-secondary)"
  stroke-width="1" stroke-dasharray="3 3" marker-end="url(#arrow)">`. `fill="none"` matters:
  a path without it fills black.
- Only `M`, `L`, `H` and `V` commands: straight runs with L-shaped bends. No curves, no
  diagonals, one `M` per path.
- Start on the source tile edge. Stop 3px short of the target edge (the arrow head ends at the
  last point). An arrow may also start or end at a container edge, meaning "this whole place".
- Leave a tile from a free side: right or left when the label is underneath, bottom when the
  label is beside. Two arrows on the same side sit at least 12px apart (for example y=114 and
  y=128 on a tile spanning 100 to 140).
- Route around, never through: before writing a segment, check it against every tile, every
  label and every container title. If it would cross one, add a bend and run it through a
  corridor (the gap between columns, rows or containers).
- Arrows may cross each other when there is no other way; keep it to one or two crossings.
  Two arrows on top of each other for a stretch read as one, so give each its own line.
- Only one direction per arrow. For a request and its reply, draw the request only.

## Arrow labels

- One to two words, `ts`, in clear space next to the arrow: above a horizontal run
  (`y = run - 10`, centred on the run) or beside a vertical run (`x = run + 6`, start anchor).
- Never on the line, never across a container border: in the gap between two containers, or
  fully inside one.
- Skip a label when source and target already say it (a user to a web app).

## Patterns

- **Left to right request flow**: people and screens on the left, services in the middle,
  data and outside services on the right. Labels under tiles, arrows horizontal.
- **Top-down layers or regions**: edge (DNS, load balancer) at the top, compute in the middle,
  data at the bottom. Labels beside tiles so arrows can drop vertically.
- **Mirrored regions**: draw the second region as a mirror of the first so matching parts
  (two databases) face each other across the gap and replication is one straight arrow.
- **Before and after**: two containers side by side titled "Today" and "After the change",
  the same tiles in the same places, changed tiles in a new category or dashed as planned.
- **Shared services**: a wide container along the bottom; one arrow per region to the
  region's bottom edge instead of one arrow per tile.
