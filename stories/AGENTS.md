# stories/

Storybook is Glaze's shop window (https://ui.celados.com): every story is something the owner
and downstream teams look at. A story that renders but looks broken is a broken deliverable.
Server, e2e and the rest: [docs/storybook.md](../docs/storybook.md).

## Look before you call it done

A new story, a reworked story, or a change to what a story renders is done only once you have
**looked at screenshots of it**. Typecheck and e2e passing does not count: e2e checks behavior,
not layout.

```sh
bun run sb:shot <story-id or part of one...> [--both]   # .scratch/sb/shots/<id>[.dark].png
```

`queued-stack` captures every Queued Stack story; `--both` adds dark. It exits non-zero when a
story throws or the theme did not apply. Open each PNG (Read tool).

What to look at:

- **A story you added or changed**: each of its stories, at rest, light and dark.
- **The state the story is about**, when it is not the resting one (open, hovered, expanded,
  dragged, resized): `sb:shot` captures rest only, so drive it with a short Playwright script
  in `.scratch/` (the e2e spec's steps are a good start) and screenshot that state too.
- **A shared layer** (a token, style function, motion value, or a component other stories
  compose): a few representative stories of each kind it reaches, not every story.

What to check:

- nothing overlaps, clips or escapes its container, and floating parts sit where they belong;
- the page shows the component, not test plumbing: no bare values (`none`, `null`, JSON);
- every demo control is a Glaze component (`Checkbox`, `Switch`, `button()`, `input()`), and a
  set of buttons that picks one state shows which is picked (`aria-pressed` and a variant);
- dark mode holds when colors, surfaces or a new component are involved.

In the hand-off, name the stories and states you looked at. A change you did not look at is
reported as not looked at, never as done.

## Story conventions

- A value a test reads goes through `Readout` (`fluid/input-story.tsx`): `<Readout name>` is
  hidden test state; `<Readout name label="Picked">` is a receipt a viewer needs too (what a
  form submitted, the item a menu picked). `bun run lint` (`scripts/lint-story-plumbing.mjs`)
  rejects hand-written `data-readout`, `<output data-testid>` and bare checkbox / radio inputs;
  a story about the native element itself marks the line with `// story-lint-allow: <reason>`.
  Diagnostic probes (`*-probe.tsx`) are exempt.
- A preview that floats something over another part (a stack over a composer, a popover over a
  field) gives it its own positioned container holding only those parts; offsets measured from
  "the page" break as soon as anything is added below.
