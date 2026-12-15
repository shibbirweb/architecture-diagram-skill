# Pre-flight checklist

Walk this before showing a diagram. The validator covers the items marked (v); look at the
rendered diagram once for the rest. Without a shell, check every item by hand.

## Content

- Every tile and arrow comes from the code, the ticket or the person's words. Assumed parts
  are named in the reply; planned parts are dashed tiles.
- Each arrow means one thing in one direction, and its label (if any) is one or two words.
- Nothing important is left out to make the layout easier; a part that does not fit gets its
  own diagram.

## Arrows (v for all but the last)

- Each arrow is a dotted `<path>` with `fill="none"` and an arrow head.
- Only horizontal and vertical segments; each bend is an L, not a curve or a diagonal.
- It starts on its source tile edge and stops about 3px short of the target edge.
- It crosses no tile, no tile label, no arrow label and no container title. Check every
  segment against every box: labels under icons are the usual victim of a vertical arrow.
- Two arrows never run on top of each other.
- Crossings between arrows are rare and unavoidable.

## Labels and tiles (v)

- No two labels overlap; no label overlaps a tile.
- No label or tile sits across a dashed container border.
- Every container has a title in a corner, and no arrow crosses it.
- Text is 12px or 14px only, weights 400 or 500, sentence case (the validator warns on Title
  Case).
- No em-dash character anywhere.

## Colour and legend (v)

- 2 to 5 categories, each with its own colour, the same colour on every tile of it.
- The legend lists each category once, with the matching swatch, and a "Planned" item when a
  dashed tile exists.

## Canvas (v)

- viewBox width 680 (or 960 in file mode); height is the drawing plus about 40.
- Nothing outside the viewBox, no `transform`, one `<svg>` with `role="img"`, `<title>` and
  `<desc>`.

## Last look

- The main flow reads in one direction (left to right or top to bottom).
- Gaps are even: columns and rows line up, containers have similar padding.
- It reads in a dark theme too (file mode: the template's variables; widget mode: the host's).
