# Task 3: the utilisation layer

Written 2026-11-14 from the settled sections of [next round](next-round.md). This page decides
the shape; it does not reopen "Settled". UI SDK 0.1.0-beta.2.

## The public surface

| Subpath                            | Source                        | Holds                                             |
| ---------------------------------- | ----------------------------- | ------------------------------------------------- |
| `@celados/glaze/<name>`            | `src/components/<name>.tsx`   | pre-bound components                              |
| `@celados/glaze/primitives/<name>` | `src/primitives/<name>.ts(x)` | UI SDK re-exports and Glaze's own primitives      |
| `@celados/glaze/stylex/<name>`     | `src/stylex/<name>.ts`        | each component's style functions, plus `compose`  |
| `@celados/glaze/motion/<name>`     | `src/motion/fluid/<name>.ts`  | JavaScript motion (exists; names made consistent) |

`stylex/*` is the owner's name and is kept. `src/stylex/<name>.ts` is the style-function module
of one component; the raw `*.stylex.ts` style objects and tokens stay in `src/styles` (tokens are
already public under `tokens/*`).

**The guard that makes "no private glue" true**: a file in `src/components` imports only from
`../primitives/*`, `../stylex/*`, `../motion/*`, tokens and other components; never from
`./internal/*` or `../styles/*.stylex`. A lint (`scripts/lint-component-imports.mjs`) enforces it.
`src/components/internal/` disappears: each piece moves to the public layer it belongs to or is
deleted.

## Style functions

- A one-part component: `button(options?, ...styles)`. A component with parts:
  `switchStyle(options?)` returns one function per part, each `(...styles) => { class, style }`:

  ```tsx
  const sw = switchStyle({ size: 'sm', color: 'danger' })
  <label {...sw.row()}>
  	<Switch.Root {...sw.track(my.track)}><Switch.Thumb {...sw.thumb()} /></Switch.Root>
  	<span {...sw.label()}>Wi-Fi</span>
  </label>
  ```

- Every function calls `stylex.props` (style is an object), the app's styles last. Never
  `stylex.attrs`.
- The style lists are exported too (`switchStyleList(options).track`), for composing two parts'
  looks on one element.
- Each module's header comment states the structure its selectors assume (the parts, `data-slot`s
  and `:has()` relations). That comment is the contract.
- The serializer machinery goes: `<name>Functions(serialize)`, `parts.ts`'s `Serialize`,
  `scripts/bindings.manifest.mjs`, `scripts/generate-bindings.mjs` and its `--check` in lint.
  `src/components/button.tsx` and the other generated bindings become one-line re-exports of
  `stylex/<name>` or are removed in favour of the subpath (decide by whether a component of that
  name exists).

## Compose helpers

`withStyleX` and `chain` move from `src/components/internal/compose.ts` to `src/stylex/compose.ts`
(`@celados/glaze/stylex/compose`). `isSlot` (`internal/slot.ts`, used by banner and card) is a
structural helper: move it next to its users' primitive or to `stylex/compose`, whichever has no
cycle.

## Control frame

The frame becomes a Glaze primitive, `src/primitives/control-frame.tsx` (no StyleX), with its
look in `src/stylex/control-frame.ts`:

- `ControlFrame`, `FrameTick`, the focus forwarding (mousedown sends focus to the control) and
  `FieldFrameContext` (a field's success and reserved lines) are public there.
- `FrameAction` is built on UI SDK's button primitive (`@ui-sdk/solid/button` via
  `src/primitives/button.ts`), not hand-written: no own `aria-disabled` / `tabindex` / `render`.
- The proof is a story that builds a control from public layers only and joins a Glaze `Field`.

`oncePending` (`internal/pending.tsx`) was the local patch for #523; it moved to
`src/primitives/pending.tsx` and was removed on 2026-11-15, when the fix moved into the repack
Glaze installs (`@celados/ui-sdk-solid`).

## Motion

Public API (`motion/*`), two shapes only:

- `create<Name>(options?)` returns pointer handlers to spread on one element
  (`createSwitchDrag`, `createSliderPointer`).
- `attach<Name>(element, options?)` attaches to a container and returns its cleanup
  (`attachFluidGroup`, `attachFluidDot`; `createFluidHover(container, surface, options)` is
  renamed to `attachFluidHover` and takes the container, finding the surface by `data-slot`).

Each function's JSDoc states the structure it requires (the `data-slot`s it looks for) and the
attributes it writes. Internal helpers (`springs`, `motion-style`, `held-height`, ...) stay
exported only where an app needs them; the rest leave the `motion/*` export through an
explicit list instead of the wildcard.

## Stories and tests

- Each component: one story per state, plus one story **"Composed from the layers"** that builds
  the component from `primitives/*` + `stylex/*` (+ `motion/*`) only. Its test asserts it renders
  and behaves like the pre-bound one (same roles, same states), not that it measures the same.
- Behavior specs and UI SDK's contract (`tests/conformance`) stay as they are; no parity checks.
- The consumer check (`bun run verify:consumers`) imports one `stylex/*` function and compiles it
  in the consumer app: this closes "exported style objects compile downstream".

## Order

1. **Pilot, one agent** (simple control): the infrastructure (the `stylex/*` export, compose
   move, serializer machinery removed, the import lint, `src/components/internal` emptied except
   what step 2 moves) and **Switch** end to end, including its composed story and the motion
   rename for `createSwitchDrag`. Reviewed once (the pattern).
2. **Two agents in parallel** on the pilot's pattern:
   - Form control and list: the control frame primitive, **Field**, **Select**.
   - Popup and composite with indicator: **Popover**, **Tabs**.
     Checks per kind: "other trigger parts on a non-button host" (Menu is not built; check
     Select's and Popover's trigger).
3. **One batch**: the remaining rebuilt components (Collapsible, Accordion, Progress, Slider,
   Pagination, Checkbox, ScrollArea) and the style-only modules (badge, banner, card, surface,
   table, text, skeleton, spinner, kbd, input, avatar, dnd, aspect-ratio, chat-message,
   file-thumbnail, nav-menu, fluid-hover, thinking-*).
4. Rewrite the per-component skills as one batch skill for task 4, from what steps 1–3 settled;
   trim [conventions](conventions.md) to match. Done 2026-11-15:
   [`glaze-build-batch`](../../.agents/skills/glaze-build-batch/SKILL.md).

Defects follow [backlog](backlog.md): only a blocking one is chased.
