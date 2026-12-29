# Next round: what is settled and what to do

Written 2026-11-14, when the first round was stopped. A new session starts here: read
[AGENTS.md](../../AGENTS.md), then this page. Everything under "Settled" was agreed with the
owner and is not reopened; everything under "To verify" is a task, not a fact.

## Before anything else: move to the current UI SDK

Everything here was written against `@ui-sdk/core` and `@ui-sdk/solid` **0.1.0-beta.1**. UI SDK
is young and changes weekly. No work continues on that version: the first act of the next round
is task 1 below, and nothing else starts until it is done.

- Install the current release and read what changed since 0.1.0-beta.1: the changelog and
  releases, the shipped skill (`node_modules/@ui-sdk/core/skills/ui-sdk/`) and
  `node_modules/@ui-sdk/solid/docs/llms.txt` (new entries, renamed parts, new guides).
- Re-check every statement on this page that names UI SDK's behavior (the "Verified" section
  above all) and every draft in [upstream](upstream): a fixed defect loses its local patch and its
  draft; a changed API changes the conclusion here, in the same commit.
- Only then plan. A conclusion that no longer matches the installed version is corrected, not
  worked around.

Done 2026-11-14: 0.1.0-beta.2, a patch release. Every behavior statement on this page and every
draft was re-checked on it; see the dated entry in [decisions](decisions.md#settled).

## Settled

### The principle

Glaze adopts UI SDK's model and never aligns with the Ark/Zag build
([AGENTS.md](../../AGENTS.md#the-principle-on-next)). UI SDK already provides more than 90% of the
behavior primitives; the work is composing them with StyleX and motion so Storybook renders
every state and the tests pass. UI SDK's defects have been small and locally patchable
([upstream drafts](upstream)).

### The public surface: four layers

- **Components**: pre-bound compositions, what an app uses day to day (`<Switch label="…" />`).
- **`primitives/*`**: UI SDK re-exported, plus Glaze's own extensions ([primitives](../primitives.md)).
- **`stylex/*`**: each component's style functions, so an app can bind the look itself. The
  subpath name is the owner's working name; settle it in the plan.
- **`motion/*`**: the JavaScript motion functions.

The design never stands in the way of an app that composes freely in a special case. The rule
that makes this true:

> Every styled component can be written from the public layers alone. A styled component holds
> no private glue.

A component that needs private glue is a defect of one of the layers under it, fixed there.

### Slot

There is no Slot component, no `asChild`, no `cloneElement`. Pass-through is `render` only, as
in Base UI: `render={(props, state) => <a {...props} href="/settings" />}`.

It can be this simple because UI SDK has no per-component glue between behavior and parts. A
primitive defines slots; each slot yields props (attributes, handlers, a ref) and state;
`usePart(primitive, slot, args, props, tag)` merges them with the caller's props and renders one
element; catalog components are `createParts(primitive, { slot: tag })`, a table. Putting
behavior on another element is spreading those props on it. Solid's props are reactive objects,
so the spread keeps reactivity (never destructure; add and remove with `merge` and `omit`).

What limits pass-through is structure, not style:

- A styled part that draws more than one element (a row with icon, label and shortcut, the
  control frame, a decorative thumb): `render` swaps the host, not the content. Free-form content
  uses the primitives.
- Styles that select on structure (`:has(> [data-frame-control])`).
- The slot's own attributes (`role`, `tabindex`, `aria-controls`, state attributes, `data-slot`)
  stay the part's; naming attributes (`aria-label`, `title`, `autocomplete`, ...) can be replaced.
- Parts find their root through context, so they render inside the root's owner tree.

### Style functions

StyleX compiles `stylex.create` to objects of atomic class names; the merge
(`stylex.props(a, b, c)`, a later style wins per property) happens at run time and is the only
reliable override. A class string appended afterwards bypasses it: two atomic classes for one
property land on the element and the stylesheet's priority decides.

So every style function has the shape `button()` already has (`src/styles/button.ts`):

```tsx
<a {...button({ variant: 'link' }, my.wide)} href="/rules" />
<Dialog.Root {...d.root(my.root)} />
```

- One function per part. Options choose the variant; the app's StyleX styles are arguments,
  merged last inside the function, so they win.
- It returns spreadable `{ class, style }`. On a UI SDK part `style` is an **object**
  (`stylex.props`), never CSS text (`stylex.attrs`): text has to be parsed to merge and a split
  on `;` truncates values ([pitfalls](pitfalls.md)).
- Never write `class` after the spread to override; pass the style in.
- The style list is exported as well (as `buttonStyleList`), for composing several parts' styles
  on one element.
- A style function's assumptions about structure (the parts and `data-slot`s it selects on) are
  part of its contract and are documented with it.

### State, measurements and look use three channels

- **State** (open, checked, disabled, entering, leaving): UI SDK's `data-*` attributes. A switch
  emits no style when it toggles. Look is written in StyleX as selectors on these attributes.
- **Measurements** (`--anchor-width`, `--available-height`, the transform origin): CSS variables
  UI SDK writes in inline `style`, mostly on popups, plus a few functional styles (hiding a
  select's native input).
- **Look**: class, from StyleX.

Only the `style` attribute has several writers (UI SDK's variables, StyleX's dynamic custom
properties, the app's `style`). `withStyleX` (`src/stylex/compose.ts`) merges
StyleX's and the app's by key, the app winning, as a function of the part's state; UI SDK's
`usePart` then combines that with the slot's own. Tests: `tests/storybook/style-merge.spec.ts`.

### Motion

Three kinds, bound three ways:

- **State motion** (open and close, a checked thumb's travel, hover, press, fades): CSS in StyleX
  on `data-starting-style`, `data-ending-style` and the state attributes. It travels with the
  class. Presence is never JavaScript's.
- **Pointer-following motion** (Switch drag, Slider pointer): framework-neutral functions in
  `src/motion/fluid/*` that return pointer handlers, spread on the element.
- **Shared motion across siblings** (Fluid Functionalism's hover pill sliding between items:
  `attachFluidGroup`, `createFluidHover`): a function attached to the container by `ref`.

The last two find elements by `data-slot` and depend on neither Solid nor a component's private
state. Of the eleven rebuilt components, eight have no JavaScript motion.

### How the work is run

- Remains are deleted first, so nothing is left to align to.
- Work is dispatched in batches by kind (simple control, popup, composite with indicator, list,
  form control), done locally, verified and reviewed once per batch and per pattern
  ([review router](../review-router.md)). No pull request, CI wait or review round per component.
- A dispatcher hands a subagent one brief with the answers (the API shape, the file to copy, the
  commands, the known traps), not a reading list. With that, the implementation is patterned
  enough for a cheaper model; the slow part is verification and fixing failed tests.
- **UI SDK defects are triaged, not chased** ([backlog](backlog.md)). Only a blocking defect (the
  component cannot be used as documented) is investigated, patched with an `UPSTREAM-` marker and
  filed. A minor one gets one line in the backlog and the work moves on: no reproduction harness,
  no workaround, no blocked batch. Perfection is not the goal.
- The first round's four unfinished branches are discarded.

## Tasks, in order

All five are done; the round is closed (2026-11-15).

- Task 1, 2026-11-14: 0.1.0-beta.2, all drafts filed.
- Task 2, 2026-11-14: remains deleted; ScrollArea rebuilt on UI SDK, so no Zag is left.
- Task 3, 2026-11-15: the utilisation layer ([plan](utilisation-layer.md)): `stylex/*`,
  `motion/*`, `primitives/control-frame`, `stylex/compose`; no private glue.
- Task 4, 2026-11-15: every remaining component rebuilt in batches by kind (lists, popups,
  leftovers, forms), each verified and reviewed once.
- Task 5, 2026-11-15 (the closing commit): the README, [provenance](../provenance.md),
  [architecture](../architecture.md) and the [Glaze skill](../../skills/glaze/SKILL.md) with
  its catalog describe the four layers; [theming](../theming.md) holds the tokens contract the
  README used to; the [downstream migration](downstream-migration.md) is planned, with a
  prototype codemod (`scripts/codemod-next.mjs`).

1. **Upgrade UI SDK** to its current release and walk [upgrade](upgrade.md): drop each local
   patch whose defect is fixed, add `src/primitives/<name>.ts` for new entries, re-check the
   drafts in [upstream](upstream) and file the ones that still hold.
2. **Delete the remains**: `src/headless`, `@celados/zag`, every component, story and test still
   on them, the Ark-era gates (`generate-machine-props-check.mjs`,
   `generate-native-props-check.mjs`), the legacy ledger and its lint, and the Ark-era docs
   (`docs/solid-headless`, `docs/migration-machine-props.md`). Storybook shrinks to the rebuilt
   components; that is intended. Before deleting a component, list its states and scenarios
   (story names are enough): that list is its only inheritance.
3. **Plan the utilisation layer** (plan: [utilisation layer](utilisation-layer.md)) (StyleX, motion, Storybook), then carry it out on one component
   per kind before any batch:
   - Style functions in the shape above for every component, exported under the public subpath.
     Remove the multi-serializer machinery (`buttonFunctions(serialize)`,
     `scripts/bindings.manifest.mjs`, the generator, the drift lint) once nothing needs a second
     serializer.
   - `motion/*` as a public API: one signature per kind (handlers to spread, a `ref` to attach),
     and the structure each function requires.
   - Make the control frame a public primitive with public styles, export `withStyleX` and
     `chain`, and rework the eleven rebuilt components to "no private glue" ([verified
     list](#private-glue-in-the-rebuilt-components)).
   - Stories and tests restructured for the new layer: every state a story, behavior tests and
     UI SDK's contract.
   - Rewrite the per-component skills and the per-component parts of [conventions](conventions.md)
     for batches. Done 2026-11-15: one skill,
     [`glaze-build-batch`](../../.agents/skills/glaze-build-batch/SKILL.md), replaces
     `glaze-port-component` and `glaze-review-port`; conventions keeps only the rules in force.
4. **Rebuild the remaining components in batches by kind**, each batch from one brief, verified
   and reviewed once.
5. **Close**: README, provenance and the skill catalog describe the new surface; the downstream
   migration is mechanical (a codemod and the type checker), planned then, not now. Done:
   [downstream migration](downstream-migration.md).

## Verified 2026-11-14

Measured in the browser on raw primitives (UI SDK 0.1.0-beta.1), or read from the source named.
The measured statements were measured again on 0.1.0-beta.2 (2026-11-14) and hold unchanged.

### A slot rendered as another element

`render` keeps role and keyboard for a part that sets its own role and `tabindex`; it does not
for a part that leans on the native `<button>`.

- **`MenuItem` as `<a href>` or `<div>`**: `role="menuitem"`, `tabindex="-1"`, the arrow keys
  reach it, Enter and Space select and close (the link is followed), `disabled` blocks both.
  Same as the default item.
- **`Switch` as `<div>`**: `role="switch"`, `tabindex="0"`, Space toggles, Enter does not (as
  the native one), `disabled` removes it from the Tab order and blocks keys and click.
- **`PopoverTrigger` as `<div>`**: no role, no `tabindex`; Tab skips it and only a click opens
  it. UI SDK writes `type="button"` and `disabled` onto the `<div>`, where they mean nothing.

So: a button-based part is rendered as a `<button>` or as an element that is natively focusable
and activatable (`<a href>`); a styled component never offers a non-interactive host for one.
Whether every trigger part behaves as `PopoverTrigger` was not measured; assume it does.

### Style precedence on one key

On a key the slot writes, the slot's value is what the page sees; other keys pass through.
`PopoverContent` given `--anchor-width`, `--transform-origin`, `position: static` and `color`
kept its own two variables and `position: fixed`, and kept the passed `color`. The function
form of `style` (a function of state) behaves the same. Whether the slot wins at merge time or
by writing again later was not determined; it does not matter to the rule: **never style a
property or variable a part's Styling section lists as its own.**

### Private glue in the rebuilt components

Read in `switch.tsx`, `popover.tsx`, `tabs.tsx`, `select.tsx`, `field.tsx`. Switch, Popover and
Tabs already hold nothing an app could not write from the layers. What is in the way of "no
private glue":

- **The control frame is private** (`src/components/internal/control-frame.tsx`):
  `FieldFrameContext` (a field's success and reserved lines, read by its controls),
  `FrameAction` (a hand-written button behavior from no primitive, with its own `aria-disabled`,
  `tabindex` and `render`), the mousedown that sends focus to the control, and `ControlFrame` /
  `FrameTick`, which the Select trigger draws inside a Field. `./internal/*` is not exported, so
  a control an app builds cannot join a Glaze `Field`. This is the one real gap: make the frame
  a Glaze primitive (`src/primitives`) with public styles, and build `FrameAction` on UI SDK's
  button. Done 2026-11-14: `primitives/control-frame` and `stylex/control-frame`; Field and
  Select are built on them, and an app's own `<input>` joins a Glaze `Field` (Field's "Composed
  from the layers" story).
- **Generic helpers that only need exporting**: `withStyleX` and `chain`
  (`src/components/internal/compose.ts`).
- **No public path for per-component styles**: `package.json` exports no entry for
  `src/styles/*.stylex.ts`.
- **Workarounds for UI SDK**: Select named its listbox from the trigger's label
  (`UPSTREAM-LISTBOX-NAME`) and `oncePending` delayed a root until controlled inputs settled.
  Both are gone (2026-11-15): the fixes live in UI SDK
  ([backlog](backlog.md)).
- Legitimate composition, not glue: contexts that carry a look to parts (`TabsLookContext`,
  `SelectContext`), the rows a list draws from `items`, the indicator, the label row.

### The style-function bindings have one serializer

Every generated binding calls `solidSerialize` (`src/components/internal/serialize`); nothing in
`design/`, `scripts`, `tests`, `stories`, `patterns` or `examples` supplies another. The factory
form (`<name>Functions(serialize)`), the manifest, the generator and the drift lint can go.

### Motion functions, as they are

- `createSwitchDrag()`: returns pointer handlers for the frame.
- `createSliderPointer(options)`: returns pointer handlers.
- `attachFluidGroup(root, options)` and `attachFluidDot(wrap)`: take the element.
- `createFluidHover(container, surface, options)`: takes two elements.

Two shapes are in use (handlers to spread, an element to attach). The public API keeps exactly
these two and names them consistently (`create…` returns handlers, `attach…` takes the element
and returns its cleanup).

## To verify

Still open; each is a task, not a fact.

- **Exported style objects compile in a consuming app.** Glaze ships source and the app compiles
  it, so it should hold; prove it in the consumer check when `stylex/*` gets its export. Task 3.
- **Field errors are not announced**:
  asked upstream (https://github.com/vercel-labs/ui/issues/534); build nothing until it answers. Task 1. At
  0.1.0-beta.2 it is still not live (no `aria-live` or `role`, mounted only while shown).
- ~~**Posting upstream**~~ settled 2026-11-14: posting works. All drafts were filed
  (vercel-labs/ui #511–#533; NumberInput's spinbutton and controlled commit were already #494 and
  #479). A new confirmed defect is filed directly, no asking; the draft keeps the issue link.
- **Other trigger parts on a non-button host** (Menu, Dialog, Select triggers): measured for
  `PopoverTrigger` only. Task 3, cheaply, with each kind's first component.
  - `PopoverTrigger` as `<a href>` (2026-11-14, beta.2): a link with `aria-haspopup="dialog"`
    and `aria-expanded`, in the Tab order; Enter and Space open it without navigating, a click
    opens it and also follows the `href`. `disabled` writes `type="button"` and `disabled` onto the
    `<a>`, no `aria-disabled`: it stays focusable and a click still navigates (only opening is
    blocked). Usable enabled; [backlog](backlog.md).
  - `TabsTab` as `<a href>` (2026-11-14, beta.2; UI SDK documents it): `role="tab"`, roving
    `tabindex`, arrows move focus (and follow the link when `automatic` selects), Enter and
    Space select and follow it, `disabled` sets `aria-disabled` and blocks the click and the
    navigation. Same as the button tab.
  - `SelectTrigger` measured 2026-11-14 (0.1.0-beta.2): `render` as a `<div>` keeps
    `role="combobox"`, the ARIA and a stray `type="button"` but gets no `tabindex`, so Tab skips
    it and Enter, Space and ArrowDown cannot reach it; only a click opens it. UI SDK warns in
    development ("focus is native, but a `<div>` doesn't take focus"). Nothing to fix: a
    button-based part is only offered `<button>` or `<a href>` hosts.
