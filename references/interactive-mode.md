# Interactive mode

An interactive diagram is a normal diagram (widget or file mode) plus a list of **cases**. Each
case is one end to end story, such as "Shopper places an order" or "Payment declined". The
reader clicks a case and the diagram plays it: everything dims, a dot travels along each arrow
in turn, each tile lights up as it is reached with a ring around the newest one, and a caption
under the diagram says what happens at that step. Back, Play or Pause, Next, Show all and the
arrow keys let the reader step through slowly.

Use it when the person asks to see how a process runs, to click through a flow, or for an
animation; or offer it when a diagram has a few flows worth telling apart. A static diagram
stays the default.

## What to add

Start from a finished, validated static diagram. All the animation lives in
`assets/interactive-runtime.js`; you only add data.

1. **Ids.** Every tile gets an `id` (`t-orders-api`), every container an `id` (`k-backend`),
   every connector an `id` (`c-orders-api-to-database`). The templates already have them.
2. **Ends of each arrow.** Every connector gets `data-from` and `data-to` with the ids of the
   tile (or container) it starts and ends at. The validator checks they match the geometry.
3. **Labels.** Each tile label gets `data-for="<tile id>"` and each arrow label
   `data-for="<connector id>"`, so labels dim and light up with their tile or arrow.
4. **Three blocks after the legend**, in this order:

```html
<div class="diagram-controls"></div>
<script type="application/json" class="diagram-cases">
{
  "cases": [
    {
      "id": "order",
      "title": "Shopper places an order",
      "steps": [
        {"conn": "c-shopper-to-storefront", "caption": "The shopper opens the storefront and checks out."},
        {"conn": "c-storefront-to-orders-api", "caption": "The storefront sends the order to the orders API."}
      ]
    },
    {
      "id": "declined",
      "title": "Payment declined",
      "steps": [
        {"conn": "c-storefront-to-orders-api", "caption": "The storefront sends the order to the orders API."},
        {"conn": "c-orders-api-to-payment-provider", "caption": "The provider declines the card; nothing is saved.", "error": true}
      ]
    }
  ]
}
</script>
<script>
...the whole of assets/interactive-runtime.js, unchanged...
</script>
```

In file mode the blocks go inside `<main>` after the legend; in widget mode at the end of the
fragment. `examples/shop-file.html`, `examples/shop-widget.html` and
`examples/multi-region-file.html` are complete interactive diagrams to copy from.

## Writing cases

- **One story per case**, 2 to 4 cases per diagram. Titles are button labels: short, sentence
  case, under 48 characters ("Payment declined", not "Error handling flow").
- **Steps follow the arrows as drawn.** A step names one connector and the dot runs from its
  `data-from` to its `data-to`. The first step can start anywhere; every later step must start
  at a tile the case already reached, so the story never jumps. The API calling the payment
  provider, then the database, then the queue is fine: all three start at the API.
- **Only drawn arrows.** If a story needs a link the diagram lacks, add the arrow to the
  diagram first (and validate the layout again). Replies are not drawn, so they are not steps;
  say "and answers the shopper" in the caption instead.
- **Captions** are one sentence, under 160 characters, in plain words: what happens and why,
  not the arrow's label again. The runtime numbers them.
- **Error steps.** `"error": true` turns that arrow, its dot, the ring and the caption red, and
  the case stops there. Only the last step of a case can be an error. A different outcome
  (declined, timed out, region down) is its own case, usually sharing the first steps.
- **Planned parts** can have a case of their own; put "(planned)" in its title.

## Checks

The validator, on a diagram with a cases block, also checks: valid JSON with at least one case;
unique case ids; every step names a connector that exists and has `data-from` and `data-to`;
each step after the first starts where the case already went; error only on the last step; no
unknown fields; one `diagram-controls` div; the runtime copied unchanged and placed after the
controls and the cases; every `data-from`, `data-to` and `data-for` points at a real id.

## How it behaves

- The runtime builds the case buttons, Back, Play or Pause, Next, Show all, a step counter and
  a caption (announced to screen readers) inside `diagram-controls`.
- Each step's dot takes 0.5 to 1.4 seconds depending on the arrow's length, then waits 0.7
  seconds before the next step. With reduced motion turned on, steps change without the dot.
- Colours: the highlighted arrows use the primary text colour, the dot and ring blue, errors
  red. They work on light and dark backgrounds.
- In widget mode the host runs the script after the fragment has streamed in, so the controls
  appear when the diagram is complete.
