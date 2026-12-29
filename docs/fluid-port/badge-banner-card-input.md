---
type: Reference
title: Fluid port: badge, banner, card, input copy, input group
status: active
description: >
  Phase 2 B1 ports: no Radix twin; additions and recorded differences.
when: >
  Re-porting, reviewing or syncing this component, or adding a recorded difference or Glaze addition for it.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T12:00:00+08:00 }
---

# Phase 2 (B1): badge, banner, card, input copy, input group

These five are `registry/default/*` components with no Radix twin. They are
Solid only, like the rest of Phase 2; their scenes declare `bindings: ['solid']`.
The cases live in `verification/fluid/reference/fixture-content.tsx` and
`stories/previews/fluid-fixture-content.tsx` (data in `fixture-data-content.ts`), the scenes
in `scripts/render-check/scenes-content.mjs`, the semantics in
`verification/fluid/semantics-content.ts`. Since reorg wave 1 (#46) InputCopy is
`Clipboard` (`clipboard`) and InputGroup / InputField are `FieldGroup` / `Field`
(`field`), replacing the older clipboard, field and input components
([forms](forms.md)).

| Symptom                                                             | Cause                                                                                                                                    | Fix                                                                                                                             |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| A dynamic style (`(color) => ({ backgroundColor })`) paints nothing | `stylex.attrs()` writes the inline variable kebab-cased (`--x-background-color`) while the emitted rule reads `--x-backgroundColor`      | Dynamic styles set a `defineVars` variable (`[vars.hue]: color`); static rules read it (badge, card columns)                    |
| `Unexpected 'stylex.when.ancestor' call at runtime`                 | The relational selector was assigned to a constant outside `stylex.create`                                                               | Write `[stylex.when.ancestor(...)]` inline as the computed key                                                                  |
| Lint error `no-lookahead-selectors`                                 | `stylex.when.descendant` (and `:has()` ancestors) have limited support                                                                   | The parent learns the child from its resolved children and tells the parts by context (card header, banner)                     |
| A part reads the card's default context                             | `children()` resolved the children in the component's own owner, before the provider that wraps them                                     | Resolve inside a child component of the provider (`CardChildren`, `BannerChildren`)                                             |
| `REACTIVE_WRITE_IN_OWNED_SCOPE` for a flag learned from children    | The signal is written from a render effect                                                                                               | `createSignal(false, { ownedWrite: true })` (the write is the point)                                                            |
| Title/description heights off the reference                         | A text part inherited the 1.5 root line height                                                                                           | Every text part names its role's line box (`size.subtitleLine`, `size.captionLine`; FF `typeClass`), not a ratio                |
| A description wraps one word differently                            | FF's base layer sets `p { text-wrap: pretty }`                                                                                           | `textWrap: 'pretty'` on the part                                                                                                |
| One-quantum edge on a 1px image outline in dark mode                | Tailwind v4 resolves `outline-white/10` to an oklab literal (white is `0.999994`), not `rgb(255 255 255 / .1)`                           | `color-mix(in oklab, rgb(<overlay>) 10%, transparent)`                                                                          |
| A blurred backdrop differs in a speckle pattern                     | v4's `backdrop-blur-sm` is 8px (v3: 4px)                                                                                                 | `blur(8px)`                                                                                                                     |
| The check mark shows a dot at its tip while drawing                 | Motion's `pathLength` writes `stroke-dasharray: <len> <1 - len>` (period 1, a second round cap at the path end); framer writes `<len> 1` | Write the dash by hand (`drawPath` in `src/motion/fluid/swap.ts`)                                                               |
| The reference mounts a swapped-in glyph a frame later than Glaze    | FF mounts it from a React commit that runs after the clock step in which the exit finished                                               | Scenes step 16ms at a time (`frames` in `scenes-content.mjs`)                                                                   |
| Reference frames come from someone else's fixture                   | `~/.cache/glaze/fluid-reference/<rev>` is shared by every worktree: a parallel run rewrites `fixture.tsx` and rebuilds it                | Give the worktree its own reference: `FLUID_REFERENCE_DIR=~/.cache/glaze/fluid-reference-<name>` (copy the cache with `cp -Rc`) |
| A Tooltip without a provider throws `ContextNotFoundError`          | The delay-gate context had no default (Solid 2 cannot default to `undefined`)                                                            | `createContext<GroupState \| null>(null)`: a standalone Tooltip is valid, as in FF                                              |

## Glaze additions and recorded differences (Phase 2, B1)

- **Tokens.** New density tokens (default / compact): `size.badge{Height,Px,Gap,Dot}`
  (24/20, 10/8, 6/4, 7/6), `size.copyPy` (8/4), `size.card{Pad,Gap,InlinePy,MediaIcon,ButtonIcon}`
  (16/12, 12/10, 14/10, 18/16, 14/12), `size.dismissIcon` (15/13) and
  `size.banner{Icon,Line,Pull,DismissGap}` (20/16, 20/18, 4/5, 8/6). They name FF's per-size
  Tailwind values; the compact theme restates every one.
- **Badge.** FF's legacy `sm`/`md`/`lg` sizes are dropped: `size` is the two-step ladder
  (`SizeName`) and, omitted, follows the density theme. `shape` is a new pin. FF's 17 named hues are
  replaced by the per-component `color` (status, `'gray'` or a brand bundle, README
  **Per-component color**); the tint (a 15% srgb mix of `brand.primary` into the
  background) and the dot share it, and the status colors keep FF's hex in light mode.
- **Banner.** The motion is `src/motion/fluid/banner.ts`: the row (a 0fr to 1fr grid track), the
  banner (opacity, scale from 0.4, `y` for a fixed bar) and the focus hand-off are FF's
  `BannerMotion` line by line on motion values. Banners are _presence-managed_ by the
  binding: they stay mounted until the dismiss finishes; opening mid-dismiss resurrects the banner
  from where it is. `bannerMotion` is exported with FF's defaults; unless a banner passes `motion`,
  the tiers are read where the banner is themed. `BannerAction` is the foundation `Button`
  pinned compact; for `href` it renders a link, which needed `Button` to accept `href`, `target`
  and `rel` (FF's `asChild` anchor; a Glaze addition). The description/narrow layouts are CSS grid
  placements as in FF (`@container banner (width < 24rem)` for `@max-sm`); the description is
  learned by context instead of `:has()`.
- **Card.** Cards join a `CardGroup` by DOM order (a registry in the group), not by `cloneElement`
  index, so Solid can compose any wrapper-free child list; the index, count, selected neighbour and
  dividers are known after mount, so server markup has no hairlines until hydration. The group counts
  `Card`s (FF counts every valid child). Every card carries `data-fluid-hover-index`, and only an
  enabled clickable one (`data-interactive`) is a target (FF registers only clickable cards, so a
  pointer over an informational card lights its nearest clickable neighbour, and it lights a
  disabled clickable card); a pointer over an informational or disabled card lights nothing
  ([Motion](../fluid-port.md#motion)). `CardContent` stacks its parts with the card gap (FF leaves
  it unstyled and every docs example adds `flex flex-col gap-3`). `Link` is a plain
  `<a>`. An inline card holding a `CardImage` is split into image and text column from its resolved
  children. `CardGroup` hover is `createFluidHover` (axis `xy` for columns above one, a gap click within
  16px routes to the lit card); with `fluidHover={false}` nothing is attached.
- **Input copy.** The glyph swap is FF's crossfade, played by the pattern's `motion.ts` (exit on the
  `fast` exit tween over the entering glyph's `fast` spring; a repeated copy re-keys it). The tooltip
  states (`idle` / `copied` / `suppressed`), the 2000ms window, the pointer-down capture and the
  `execCommand` fallback are FF's. The row's hover state (value tint, stroke 1.5 to 2, action color)
  is `stylex.when.ancestor(':hover', marker)`, FF's `group-hover`.
- **Input group.** The Base UI `Field` becomes the Ark `Field` (label, `aria-invalid`,
  `aria-describedby`); like Base UI's `Field.Error match` the message shows while `error` stands. No highlight
  element is drawn: `attachInputGroup` is `createFluidHover` with `hidden`, reporting the nearest field.
  `labelHidden` keeps the (ghost-sized) label in the DOM but takes it out of the layout.
- **Rows registry.** `syncRows` now re-registers a row whose `data-fluid-hover-index` changed (a card
  list that gains or loses a member shifts every later index).
- **Reduced motion.** Static frames run under `prefers-reduced-motion`: banner snaps its row and fades,
  the swap keeps the fade and drops the scale, as FF's explicit branches do.
