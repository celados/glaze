# Accordion on UI SDK

> Task 3 (2026-11-14): the look is `src/stylex/accordion.ts` (`@celados/glaze/stylex/accordion`,
> `accordionStyle(options)` → one function per part (root, item, header, trigger, label, labelReserve, labelText, chevron, glyph, panel, body) and `accordionStyleList` (options `highlight`, `size`)); the component imports public layers only, and
> `stories/fluid/accordion-composed.tsx` builds it from the public layers.

Branch `next-port/accordion` off `next` (`116914b8`), `@ui-sdk/core` and `@ui-sdk/solid`
`0.1.0-beta.1`, Chrome for Testing (`channel: 'chromium'`), 2026-11-14. The old component is the
Ark/Zag Accordion of `next` (`src/components/accordion.tsx`, the JavaScript motion in
`src/motion/fluid/accordion.ts`).

## Card (dispatcher)

| Field            | Value                                                                                   |
| ---------------- | --------------------------------------------------------------------------------------- |
| UI SDK entry     | `@ui-sdk/solid/accordion`                                                               |
| UI SDK docs page | `node_modules/@ui-sdk/solid/docs/components/accordion.md`                               |
| Twin             | Tabs (a composite with look context and data-prop triggers); Popover for CSS enter/exit |
| Budget           | M (3 points, plan §7.3)                                                                 |
| Styled file      | `src/components/accordion.tsx`                                                          |
| Style files      | `src/styles/accordion.stylex.ts`                                                        |
| Motion files     | `src/motion/fluid/accordion.ts`                                                         |
| Seam to add      | `src/primitives/accordion.ts`                                                           |

**Oracle**: `stories/fluid/accordion.stories.tsx`, `stories/fluid/accordion-docs.tsx`,
`tests/storybook/accordion.spec.ts`, `tests/storybook/root-provider-navigation.spec.ts`,
`tests/ssr/hydration/components/accordion.spec.ts`, `tests/headless/e2e/tests/accordion.spec.ts`,
and the `fluid-accordion` scenarios of `verification/fluid/semantics.ts`.

**Dispatcher additions**: content ownership (the trigger is a row Glaze designs → `label`,
`icon`, no `children`; the panel is the app's region → `children`); the panel's height becomes
CSS on UI SDK's state attributes and `--accordion-panel-height`, measured as the first height
exit; `AccordionGroup` kept only if it is Glaze design; RootProvider cases cease to exist.

## Verdict

- **Rebuilt the UI SDK way.** `Accordion`, `AccordionItem`, `AccordionHeader`,
  `AccordionTrigger`, `AccordionPanel` and `createAccordionController` are UI SDK's anatomy and
  props verbatim (the SDK props gate checks them, `Accordion<A, B>` and `AccordionItem<A>` at
  their instantiations and inference). Glaze adds the FF look in CSS: the row, the chevron, the
  hover fill, the open tints, the focus ring, and the panel's height and fade.
- **No JavaScript motion.** The panel's height runs between 0 and UI SDK's measured
  `--accordion-panel-height` on `data-starting-style` / `data-ending-style`, the chevron turns on
  a CSS transition. `src/motion/fluid/accordion.ts` is no longer imported by the accordion (it
  keeps only `attachFluidChevron`, for the Ark tree view; see Gaps 5).
- **Height exits work in UI SDK** (the first measured, [below](#panel-motion-height-exit)):
  UI SDK keeps the panel mounted until its CSS height transition has finished, both interrupts
  continue from the current height, and nothing is cut. No upstream draft.
- **`AccordionGroup` is gone** ([decision](#accordiongroup)): its design of its own (the
  travelling hover highlight, the 0.7 dim, the springing ring) is deferred to the shared
  list-highlight module (hand-over in Gaps 12); without it the group and the plain accordion
  render the same.

## Requirements (implementer)

Read from the old styled file, its styles and motion, the stories (`Fluid/Accordion`, the FF
docs examples, the fixture, `root-provider-navigation`), their specs and the `fluid-accordion`
semantics, for what they achieve. Each row is **experience** (what a user sees, hears or does)
or **mechanism** (how Ark/Zag delivered it); only mechanism is dropped.

| #   | Requirement (from the old component)                                                                                   | Experience or mechanism                                                              | How it is met on UI SDK (or dropped / needs dispatcher decision)                                                                                                                                                                                                                                                                                                                                                 | Test                                                                                                                                                                                                                                                 |
| --- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | APG accordion: `aria-expanded`, the trigger controls a region labelled by it, closed panels out of the tree            | experience (accessibility)                                                           | UI SDK, plus a heading around each trigger (new: `AccordionHeader`, an `h3`). `checkPattern('accordion')` passes on 6 stories, LTR and RTL, no known problem                                                                                                                                                                                                                                                     | contract: structure scenario, pattern checks                                                                                                                                                                                                         |
| R2  | Enter and Space toggle; one open at a time closes the other                                                            | experience (keyboard)                                                                | UI SDK                                                                                                                                                                                                                                                                                                                                                                                                           | contract: "Enter and Space toggle…"                                                                                                                                                                                                                  |
| R3  | Arrow keys, Home and End move between triggers (Ark), disabled skipped                                                 | experience (keyboard); dropped by dispatcher decision (current APG)                  | **Behaviour change** (dropped): UI SDK follows the current APG, which removed them; Tab and Shift+Tab move between triggers. The contract asserts the arrows and End leave focus where it is                                                                                                                                                                                                                     | contract: "Tab moves through every trigger…"                                                                                                                                                                                                         |
| R4  | A disabled item is dimmed and never opens                                                                              | experience                                                                           | Met (opacity 0.5, no pointer events). **Behaviour change**: the trigger is a focusable `aria-disabled` button (UI SDK's model), where it was a disabled button out of the tab order, so each disabled item is one more Tab stop. Root, item and trigger `disabled` all reach UI SDK                                                                                                                              | spec: hover/disabled, disabled accordion; contract: Tab order (the disabled trigger is a stop), disabled scenario                                                                                                                                    |
| R5  | `multiple`; `collapsible={false}` keeps one open; `collapsible` defaults to true                                       | experience                                                                           | UI SDK (its default is true too); the open trigger of a non-collapsible accordion reports `aria-disabled` and is not dimmed (no `data-disabled`)                                                                                                                                                                                                                                                                 | contract: multiple, collapsible scenarios                                                                                                                                                                                                            |
| R6  | The panel springs open (fast tier) and closes on the fast exit; its text fades with it (60ms in, 40ms out)             | experience (motion)                                                                  | CSS: `height` on `--accordion-panel-height`, `fastSpringDuration`/`fastSpringEasing` opening, `fastExit` ease-out closing; opacity `fastExit` × 1 opening, × 2/3 closing (conventions §4: a ratio of a token, the comment names FF's 60ms / 40ms, and the tests assert the computed durations at 1× and 5×)                                                                                                      | spec: "at 1×/5× the panel opens for the fast spring and its text fades in…", "…closes for the fast exit and is removed when it ends" (computed duration = token at the tempo; measured time within −1 / +3 frames, the exit to unmount); shape at 5× |
| R7  | Rows below move with the panel                                                                                         | experience (motion)                                                                  | The panel's own height animates in the flow                                                                                                                                                                                                                                                                                                                                                                      | spec: "the rows below move with it"                                                                                                                                                                                                                  |
| R8  | Re-toggling mid-flight continues from where the panel is                                                               | experience (motion)                                                                  | Met (CSS transitions reverse; UI SDK re-measures)                                                                                                                                                                                                                                                                                                                                                                | spec: "closed mid-open … opened mid-close"                                                                                                                                                                                                           |
| R9  | A panel open on the server or at mount shows at once                                                                   | experience                                                                           | UI SDK (no starting style at mount); every frame across hydration has the full height                                                                                                                                                                                                                                                                                                                            | hydration spec                                                                                                                                                                                                                                       |
| R10 | Closed panels are hidden in the server HTML                                                                            | experience (server HTML, find in page); behaviour change recorded for the dispatcher | **Behaviour change**: by default a closed panel is not rendered at all (UI SDK unmounts it), so it is not in the server HTML and browser find-in-page cannot match its text. An app that needs it present uses `hiddenUntilFound` (`hidden="until-found"`: in the server HTML, findable, a match or a link opens the item) or `keepMounted` (`hidden`)                                                           | hydration spec (server HTML of both); spec: hiddenUntilFound                                                                                                                                                                                         |
| R11 | The chevron turns 90° on the fast spring                                                                               | experience (motion)                                                                  | CSS `rotate` transition on the fast spring tokens                                                                                                                                                                                                                                                                                                                                                                | spec: look; "at 1×/5× the chevron turns for the fast spring, both ways" (computed and measured); "turns through the angles between"                                                                                                                  |
| R12 | An item that renders open turns its chevron once at mount (FF: a `motion.span` without `initial`)                      | experience (motion, FF design)                                                       | Met in CSS on the glyph: every glyph plays one `fast`-spring animation when it is inserted, from its rest pose relative to its box (`--accordion-glyph-rest`: 0 closed, a quarter turn back open, mirrored right to left); the name never changes with state, so a toggle, a re-render or hydration does not replay it. None under reduced motion. Frames against `origin/next`: [below](#chevron-turn-at-mount) | spec: "an item that renders open turns its chevron once…", reduced motion; hydration spec                                                                                                                                                            |
| R13 | Label muted, foreground when lit (open, hovered, focused), semibold when open; the semibold copy keeps the row's width | experience                                                                           | Met                                                                                                                                                                                                                                                                                                                                                                                                              | spec: look; "does not change the accordion's width"                                                                                                                                                                                                  |
| R14 | Glyph stroke 1.5 → 2 and foreground when lit                                                                           | experience                                                                           | Met                                                                                                                                                                                                                                                                                                                                                                                                              | spec: look                                                                                                                                                                                                                                           |
| R15 | Hover fill on the row (80ms in, fast exit out), none on a disabled row                                                 | experience                                                                           | Each trigger's `::after` (`colorFade` in, `fastExit` out), behind `(hover: hover) and (pointer: fine)`                                                                                                                                                                                                                                                                                                           | spec: hover fills                                                                                                                                                                                                                                    |
| R16 | Group: one hover highlight travels between rows; the open tint dims to 0.7 while the pointer is on a closed row        | experience (FF design): deferred, needs the list-highlight module                    | **Deferred design** to the shared list-highlight module (decisions, Deferred requirements), hand-over in [Gaps](#gaps) 12. Until then the per-row fill of R15, and the open tint does not dim                                                                                                                                                                                                                    | — (deferred; old tests listed in Gaps 12)                                                                                                                                                                                                            |
| R17 | Group: one focus ring springs between rows (standalone: a 1px ring per row)                                            | experience (FF design): deferred, needs the list-highlight module                    | **Deferred design** with R16 (the travelling ring is part of the same module, hand-over in Gaps 12). Until then each trigger's static `:focus-visible` outline, 1px, the old standalone look: a stand-in, not the group's design                                                                                                                                                                                 | spec: keyboard focus                                                                                                                                                                                                                                 |
| R18 | `highlight="item"` (default): the open item, row and panel, holds a tint that follows it while it animates             | experience                                                                           | The item's `::before` on `[data-open]`, `moderateExit` fade; `highlight` is the root's (was the group's or each item's)                                                                                                                                                                                                                                                                                          | spec: look, "highlight defaults to the item"                                                                                                                                                                                                         |
| R19 | `highlight="trigger"`: the open row tints only while hovered                                                           | experience                                                                           | The trigger's `::before` on `[data-open]:hover`                                                                                                                                                                                                                                                                                                                                                                  | spec: highlight="trigger"                                                                                                                                                                                                                            |
| R20 | `size`, `styles`, `class`, native attributes and handlers, a custom `icon`                                             | mechanism (API surface)                                                              | Met; `size` and `styles` on the root, `class` / `style` (values or functions of state) and handlers on every part, the app's handler first (`preventDefault()` stops UI SDK)                                                                                                                                                                                                                                     | spec: native attributes                                                                                                                                                                                                                              |
| R21 | `AccordionRootProvider` / `useAccordion`: drive the open items from outside                                            | mechanism (Ark RootProvider)                                                         | Reshaped to `createAccordionController()` (`openAll`, `closeAll`, `open`, …)                                                                                                                                                                                                                                                                                                                                     | spec: controller                                                                                                                                                                                                                                     |
| R22 | Controlled `value` array, `onValueChange` reports it                                                                   | mechanism (API surface)                                                              | Met, `onValueChange(value, details)`; an item can refuse a change (`details.cancel()`)                                                                                                                                                                                                                                                                                                                           | spec: controller, controlled docs example                                                                                                                                                                                                            |
| R23 | Reduced motion (old: everything instant)                                                                               | experience (motion)                                                                  | Height and chevron land at once; the fade stays (conventions §4)                                                                                                                                                                                                                                                                                                                                                 | spec: reduced motion                                                                                                                                                                                                                                 |
| R24 | Unmount releases motion work, leaves no layers                                                                         | mechanism                                                                            | No motion work to release; the leak check retains no part on the production build                                                                                                                                                                                                                                                                                                                                | spec: leak + positive control                                                                                                                                                                                                                        |
| R25 | A pending controlled `value` renders once                                                                              | mechanism                                                                            | `oncePending`                                                                                                                                                                                                                                                                                                                                                                                                    | pending-values (production)                                                                                                                                                                                                                          |
| R26 | New from UI SDK: `keepMounted`, `hiddenUntilFound` and links into closed panels, nested accordions with lower headings | experience (new from UI SDK)                                                         | Met                                                                                                                                                                                                                                                                                                                                                                                                              | spec: keepMounted, hiddenUntilFound, nested; contract: kept-mounted Tab order                                                                                                                                                                        |
| R27 | New: forced colors and right to left                                                                                   | experience (new)                                                                     | Highlight outline ring, GrayText disabled row; the chevron mirrored right to left (`[dir="rtl"]` ancestor)                                                                                                                                                                                                                                                                                                       | spec: forced colors, right to left                                                                                                                                                                                                                   |

## Panel motion: height exit

Production Storybook build, story `Fluid/Accordion/Motion` (first panel, 152.5px open), Chrome for
Testing, 60Hz, one sample per frame (`getBoundingClientRect().height` and computed opacity in a
`requestAnimationFrame` callback), three runs per row. Times are ms after the click. Data:
[accordion-frames.json](accordion-frames.json).

| Input (1× unless noted) | What the frames show                                                                                                                                                                                                                     |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| open                    | Mounted at 0 with `data-starting-style` and the measured variable (153px), still 0 the next frame, then 83 → 137 → 149 → 152.4 → 152.9 → settled; the variable becomes `auto`. First moving frame 30–78ms (UI SDK's two-frame start)     |
| close                   | `data-ending-style` with the variable written in px (152.5); the first frame holds, then 89 → 39 → 6.8 (opacity 0.41 → 0.04 → 0); the panel is removed the next frame (71–83ms). The 60ms tween ends between frames                      |
| close at 5×             | 19 frames from 152.5 to 0; the frame at **0px is painted**, the panel is removed the next frame (~330ms)                                                                                                                                 |
| close mid-open (5×)     | Clicked at 88–103px: the exit starts at the height reached (102.6 → 93.1 → 84.3 …), only falls, paints 0 or 0.5px, then the panel is removed. 1×: clicked at 149px, same shape                                                           |
| open mid-close (5×)     | Clicked at 48–68px while closing: `data-starting-style` returns for one frame, the height holds two frames at where it was (67.5, 67.5), then grows (72.6 …) to 152.5. The same panel, never unmounted. 1×: clicked at 6.8px, same shape |
| reduced motion          | Open: 0 → 152.5 in one frame, the fade stays. Close: 0 at once, opacity 1 → 0.04 over two frames, removed ~60ms                                                                                                                          |

**Verdict: the exit plays to the end before the panel is unmounted.** UI SDK waits for the
panel's transition (the docs: "the panel stays mounted until its exit animation finishes"); at
1× the last 60ms ends between two frames, so the last painted frame is 6.8px at opacity 0 and
the 0px pose is never painted, while at 5× it is. UI SDK also makes the exiting panel `inert`
(observed, not documented; Glaze does not select on it). The re-open's two held frames are UI
SDK's two-frame start, already accepted for popups. No upstream finding.

## Chevron turn at mount

An item that renders open turns its chevron once (FF: `motion.span` without `initial`). Production
Storybook builds of `origin/next` (`15880a7e`, Ark + motion) and this branch (CSS animation of the
glyph), story `Fluid/Accordion/Fixture` mounted by a story switch, Chrome for Testing, 60Hz, three
runs each; the angle a user sees (box + glyph) per frame from the glyph's first frame. Data:
[accordion-frames.json](accordion-frames.json), key `chevronAtMount`.

| Input                       | `origin/next` (degrees per frame)                                                                                              | This branch                                                                                                               |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| 1×                          | 0 → 21.6 → 63.2 → 83.9 → 88.8 → 89.8 → 90 (100ms; runs vary ±10° at 17ms)                                                      | 0 → 49 → 80.6 → 87.8 → 89.6 → 89.9 → 90 (100ms; same in all three runs)                                                   |
| 5×                          | 0 → 3.9 → 14.5 → 26.9 → 39.2 → 50.1 → 59.1 … 89.9 → 90 at 400–417ms                                                            | 0 → 5.4 → 16.3 → 28.8 → 40.9 → 51.5 → 60.3 … 89.9 → 90 at 400ms                                                           |
| reduced motion              | 0 for the first frame, then 90                                                                                                 | 90 from the first frame                                                                                                   |
| server HTML, then hydration | rest (0°) on the server HTML for as long as it is not hydrated; turns 0 → 40.2 → 77.6 → 87.2 → 89.5 → 90 after hydration, once | turns once on the server HTML (CSS, no script); after hydration every frame 90, the same glyph node, no animation started |

**Verdict: the same turn, once.** The curve and duration match (the fast spring as `linear()`
against motion's spring; at 1× the CSS turn is one frame ahead, motion's effect starting a frame
after mount). Neither replays: the old one turned once at hydration from the server's rest pose,
this one turns once at first paint and hydration leaves it (the hydration spec steps the turn's
clock on the server HTML for its course and duration; a second test holds the page on its server
HTML, sees the turn start and finish, hydrates and asserts 20 frames at 90° on the same glyph with
no second `animationstart`). Two
differences, both toward the design: reduced motion no longer shows the rest pose for a frame,
and the server HTML no longer sits at the rest pose until hydration.

## What was built (implementer)

- `src/primitives/accordion.ts` (seam), `src/components/accordion.tsx`, `src/styles/accordion.stylex.ts`
  (`accordionPartStyles`; the old `accordionStyles` rows went with the Collapsible's rebuild, see
  Gaps 5). No `src/motion/fluid/accordion.ts` of the accordion's
  own: CSS does everything. The legacy module keeps only the chevron turn the Ark tree view
  attaches (Gaps 5).
- Look context: `AccordionLookContext` carries `highlight` from the root to the items and
  triggers (Tabs' pattern); nothing mirrors UI SDK state.
- Withheld: `AccordionTrigger` `children` (row structure is Glaze's). Own keys: `Accordion`
  `highlight`, `size`, `styles`; `AccordionTrigger` `label`, `icon`. `AccordionHeader` and
  `AccordionPanel` are verbatim (`AccordionHeader`'s child is the trigger; the panel is the app's
  region, `children` a value or a function of its state, wrapped in Glaze's padded content box).
- DOM contract `dom-contract/accordion.json`: UI SDK's five parts; Glaze rows for the label
  stack, the chevron box, the panel's content box, and the pseudo-element fills.
- `map/accordion.json`: every old name (`AccordionGroup` → `Accordion`, `AccordionContent` →
  `AccordionPanel`, the RootProviders and `useAccordion` → the controller, `index` and the
  per-item `highlight` dropped, `orientation` / `loopFocus` dropped), attributes and callbacks.
- Stories: `accordion.stories.tsx` (FF docs sections, the fixture states, and the UI SDK states
  in `accordion-cases.tsx`: Disabled, Controller, Keep mounted, Find in page, Nested, Motion,
  Rtl, Native props).
- Tests: `tests/storybook/accordion.spec.ts` (23), `tests/conformance/accordion.contract.ts`
  (7 scenarios + 6 pattern checks, LTR and RTL), the hydration pair, the pending-values pair.
  `ssr` is exempt (the hydration spec asserts the real server HTML), as for Tabs and Switch.
- Call sites: `stories/fluid/accordion-docs.tsx` (the FF docs examples on the new API),
  `stories/previews/fluid-fixture.tsx` (the `fluid-accordion` case; the `standalone` modes are
  gone with `AccordionGroup`), `stories/fluid/root-provider-navigation-cases.tsx` and
  `tests/storybook/root-provider-navigation.spec.ts` (the accordion case removed),
  `verification/fluid/semantics.ts` (the accordion block moved into the spec and contract),
  `verification/fluid/fixture-data.ts` (the modes comment).

### AccordionGroup

`AccordionGroup` was Glaze design (FF's grouped accordion: one hover highlight travelling between
rows, open-row tints that hug their item, one focus ring springing between rows), not an Ark
mechanism. On UI SDK the open tints are each item's own `::before`. The group's travelling
design (the hover fill travelling between rows, the open tints dimming to 0.7 while a closed
row is hovered, the focus ring springing between rows) is deferred design, not reshaped: it is
the shared list-highlight module (decisions.md, built with Menu), whose hand-over is Gaps 12.
Until then each row fades its own fill and shows a static outline ring. A
separate root would be a name with no design behind it, so it is removed and `highlight` moved to
`Accordion`. When the list-highlight module exists it attaches to `Accordion`, not to a second
root.

## Mutations (implementer)

Dev server unless noted; each mutation reverted.

| Claim                                            | Mutation                                  | Test                                        | Result               |
| ------------------------------------------------ | ----------------------------------------- | ------------------------------------------- | -------------------- |
| the panel's height animates opening              | `transition-property: opacity`            | spec: opens on the fast spring              | caught               |
| the exit plays to the end                        | exiting height duration 0s                | spec: closes on the fast exit               | caught               |
| interrupts continue from the current height      | 0s durations on `data-starting-style`     | spec: closed mid-open / opened mid-close    | caught               |
| the chevron turns on the spring                  | `transition-property: none`               | spec: chevron turns                         | caught               |
| the open chevron is at 90°                       | drop the open rotation                    | spec: look                                  | caught               |
| reduced motion drops the height                  | keep height under reduced motion          | spec: reduced motion                        | caught               |
| the open item holds a tint                       | tint opacity 0                            | spec: look                                  | caught               |
| `highlight="trigger"` tints the hovered open row | hover tint 0                              | spec: highlight="trigger"                   | caught               |
| hover fills the row                              | hover opacity 0                           | spec: hover fills                           | caught               |
| a disabled row dims                              | opacity null                              | spec: hover fills                           | caught               |
| the ring on keyboard focus only                  | outline always 1px                        | spec: keyboard focus                        | caught               |
| the semibold copy keeps the width                | ghost at normal weight                    | spec: does not change the accordion's width | caught               |
| the open label is semibold                       | normal weight                             | spec: look                                  | caught               |
| right to left mirrors the chevron                | drop the RTL rotation                     | spec: right to left                         | caught               |
| forced colors keep an outline ring               | `outline-style: none` under forced colors | spec: forced colors                         | caught               |
| forced colors gray a disabled row                | drop the forced label color               | spec: forced colors                         | caught               |
| `highlight` defaults to `item`                   | default `trigger`                         | spec: highlight defaults                    | caught               |
| `size` reaches the root                          | drop `sizeThemes`                         | spec: native attributes                     | caught               |
| `controller` reaches UI SDK                      | omit it                                   | spec: controller                            | caught               |
| native attributes and handlers reach the trigger | drop the `rest` spread                    | spec: native attributes                     | caught               |
| panel children as a function of state            | render them as a value                    | spec: native attributes                     | caught               |
| item `disabled` reaches UI SDK                   | omit it                                   | contract: disabled scenario                 | caught (2)           |
| `keepMounted` reaches the panel                  | omit it                                   | spec: keepMounted                           | caught               |
| `hiddenUntilFound` reaches UI SDK                | omit it                                   | spec: hiddenUntilFound                      | caught               |
| the server renders the open panel                | panel content client-only                 | hydration spec                              | caught               |
| `AccordionTrigger` withholds `children`          | stop omitting it                          | gate: `withholds children`                  | caught               |
| no extra keys                                    | add `navigate` to the trigger             | gate: `extra navigate`                      | caught               |
| no leak (production)                             | keep every item element in a module array | spec: unmounting leaves no part             | caught (55 detached) |
| a pending `value` renders (production)           | drop `oncePending`                        | pending-values                              | **survived**         |
| a pending `value` renders (production)           | drop `oncePending` and the look provider  | pending-values                              | caught               |

`oncePending` alone survives for the reason Tabs recorded: `AccordionLookContext`'s provider sits
between it and UI SDK's root and absorbs the pending read. The helper stays (conventions §2).

### Timing mutations (review round 1)

Every "lasts its token time" test asserts (a) the computed duration equals the token at the
tempo (1×: `src/styles/tokens.stylex.ts`, 5×: `.storybook/motion-tempo.stylex.ts`) and (b) the
measured time, from the motion's own start time to its end event (the exit: to the panel's
removal), within one frame under and three frames over the token. Each mutation scales the
duration in `src/styles/accordion.stylex.ts`, so it applies at both tempos; each was run twice,
with (a) and (b), and with (a) removed so (b) alone is proven. Dev server, 60Hz. All 40 runs red;
measured values are from the (b)-only run.

| Value changed (1× / 5×)                    | Test (at 1× and at 5×)                               | (a)+(b) | (b) alone: measured 1× / 5×                                                                 |
| ------------------------------------------ | ---------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------- |
| panel open 100 / 400ms → 40 / 160ms (×0.4) | "the panel opens for the fast spring…"               | red red | height 49.9 / 165.1ms: red red                                                              |
| panel open → 1000 / 4000ms (×10)           | "the panel opens for the fast spring…"               | red red | height 1016.8 / 4016.4ms: red red                                                           |
| panel exit 60 / 300ms → 30 / 150ms (×0.5)  | "the panel closes for the fast exit and is removed…" | red red | 1×: removed before its 40ms fade ended (no fade end): red; 5×: exit to unmount 216.0ms: red |
| panel exit → 600 / 3000ms (×10)            | "the panel closes for the fast exit and is removed…" | red red | exit to unmount 601.9 / 3019.2ms: red red                                                   |
| fade in 60 / 300ms → 24 / 120ms (×0.4)     | "…its text fades in for the fast exit time"          | red red | opacity 30.7 / 133.4ms: red red                                                             |
| fade in → 600 / 3000ms (×10)               | "…its text fades in for the fast exit time"          | red red | opacity 597.5 / 3016.3ms: red red                                                           |
| fade out 40 / 200ms → 12 / 60ms (×0.3)     | "the panel closes for the fast exit…"                | red red | fade out 15.3 / 68.2ms: red red                                                             |
| fade out → 600 / 3000ms                    | "the panel closes for the fast exit…"                | red red | exit to unmount 600.9 / 3018.9ms: red red                                                   |
| chevron turn 100 / 400ms → 40 / 160ms      | "the chevron turns for the fast spring, both ways"   | red red | turn to open 39.9 / 153.1ms: red red                                                        |
| chevron turn → 1000 / 4000ms               | "the chevron turns for the fast spring, both ways"   | red red | turn to open 1007.2 / 4005.1ms: red red                                                     |

At 1× a 30ms height exit and the correct 60ms one are two 60Hz frames apart, and the removal
lands on a frame, so the exit-to-unmount bound alone can pass 30ms; that mutation is red because
UI SDK then removes the panel before its 40ms fade has ended, which the fade-out assertion
catches. The four tests the first round rewrote (opens on the spring, closes on the exit, the
1× test, the chevron turn) are now shape tests at 5× (from 0 without stepping back, the exit
painted to its closed pose, the angles between) plus the six per-tempo timing tests above.

### Chevron turn at mount (R12) mutations

| Mutation                                                            | Test                                                                                                                                                                                                         | Result  |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| glyph `animation-name: none` (no mount turn)                        | spec: "…renders open turns its chevron from rest through the angles between…" (stepped), "at 1×/5× … turns its chevron once…"; hydration: "…turns from rest to open…" (stepped), "…does not replay its turn" | red ×5  |
| animation name only while open (a toggle replays it)                | spec: "at 1×/5× … a toggle never replays it" (a second `animationstart` after the toggles)                                                                                                                   | red red |
| keep the turn under reduced motion                                  | spec: reduced motion (the open chevron at 90° from its first frame)                                                                                                                                          | red     |
| restart the glyph's animation on client mount (replay at hydration) | hydration: "Accordion hydrates its server nodes" (the angle falls back), "…does not replay its turn" (two `animationstart`)                                                                                  | red red |

The chevron's course (rest, the angles between, open) is asserted by stepping the animation's
clock (`tests/animation-clock.ts`, conventions §8), not by sampled frames: the earlier hydration
test needed a wall-clock frame inside the 100ms turn and failed about 5 runs in 12 under
`--workers 10`.

## Commands (implementer)

Final run on the branch head after merging `next` (`50854a7b`, with #358 and #362).

| Command                                                                                                               | Exit | Counts                                                      |
| --------------------------------------------------------------------------------------------------------------------- | ---- | ----------------------------------------------------------- |
| `bun run migration:regen`                                                                                             | 0    | ledger 297 files                                            |
| `bun run typecheck`                                                                                                   | 0    | 5/5 programs                                                |
| `bun run lint`                                                                                                        | 0    | all gates, ledger 297 (111 import the old layer), 6 rebuilt |
| `bun run test:stylex-vars`                                                                                            | 0    | 198 passed                                                  |
| `bun run skill:check`                                                                                                 | 0    | 78 modules                                                  |
| `bunx playwright test` accordion spec, contract, pending-values (dev server)                                          | 0    | 56 passed, 2 skipped (leak pair, production only)           |
| the same with `--repeat-each=5` (dev server)                                                                          | 0    | 280 passed, 10 skipped, 0 flaky                             |
| `bun run storybook:build`                                                                                             | 0    |                                                             |
| `GLAZE_STORYBOOK_STATIC=true bunx playwright test` accordion spec, contract, pending-values, `pending-values.spec.ts` | 0    | 60 passed                                                   |
| `bun run test:ssr`                                                                                                    | 0    | 201 passed                                                  |
| `bun run test:ssr:hydration`                                                                                          | 0    | 14 passed                                                   |
| `GLAZE_SWEEP_ONLY='^fluid-accordion--' bun run test:diagnostics`                                                      | 0    | 18 stories, 0 findings                                      |
| call sites: `root-provider-navigation.spec.ts`, `tree-view.spec.ts` (dev server)                                      | 0    | 17 passed                                                   |

## Gaps

1. **The machine-props gate keeps rows of an export that no longer exists.** It drops rows of
   exports a map file lists, but `AccordionGroup` is removed, so no map file can list it, and its
   row (`'accordion#AccordionGroup': {}`) generates a check against a missing export: `bun run
   typecheck` fails on that one row. This branch leaves `scripts/generate-machine-props-check.mjs`
   as `next` has it (the harness PR "harness: fixes from the first bulk batch" fixes it there; this
   branch merges `next` once it lands). The stale `'accordion#AccordionContent'` part row is inert.
2. **`legacy.hydration` in `scripts/lint-migration-registry.mjs` still names `accordion`.** The
   fixture is now this component's (claim `[data-slot]`); the name is inert and the lint did not
   ask for an edit. The dispatcher should prune it.
3. **Tabs' hydration spec counts its 40 frames from page load**, so it is flaky once this fixture
   makes the shared page take a few more frames to hydrate. This branch leaves
   `tests/ssr/hydration/components/tabs.spec.ts` as `next` has it; the harness PR above fixes it.
   Until it lands, `test:ssr:hydration` fails only in the Tabs sampler.
4. **Height exits measured** (decisions "Exits not yet measured"): UI SDK waits for the CSS height
   transition before unmounting; both interrupts continue from the current height; the exiting
   panel is `inert`; a re-open during the exit holds two frames (the accepted two-frame start).
   Proposed: move "height exits such as accordion panels" to Settled, citing
   [accordion-frames.json](accordion-frames.json).
5. **Legacy removed with the Collapsible's rebuild.** PR #358 merged into `next` while this
   round ran, so this branch merged `next` and deleted the LEGACY `accordionStyles` block from
   `src/styles/accordion.stylex.ts` (the file leaves the ledger) and, from
   `src/motion/fluid/accordion.ts`, everything only the Ark Collapsible used
   (`attachFluidAccordionContent`, `attachFluidAccordionItem`, `attachFluidAccordionRow`, their
   options, `createPresence`, `Values`, the `AccordionHighlight` type and `resolveExit`'s import).
   `attachFluidChevron` and `FluidDisclosureOptions` stay for the Ark tree view, and that file
   stays on the ledger. Before #358 merged, both ways of moving the block out were refused by the
   ledger gate (its own file `src/styles/accordion-legacy.stylex.ts`: "new since origin/next … the
   ledger may only shrink"; the dependent's `src/styles/collapsible.stylex.ts`: the same, because
   the rows select `[data-disabled]`, outside the not-yet-rebuilt Collapsible's vocabulary, and
   the Ark Collapsible's disabled trigger has no `disabled` attribute to select instead).
   Proposed: the ledger gate accepts a file split off a ledgered file in the same change when the
   lines it lists move, not grow.
6. **Playwright treats `aria-disabled="true"` as not actionable.** The runner's `click` step
   cannot press the open trigger of a non-collapsible accordion (UI SDK marks it
   `aria-disabled`); the contract scenario presses it with `focus` + `Enter`, and the spec
   presses it with the pointer by coordinates (`page.mouse.click` at the trigger's centre),
   so that path is not keyboard-only. Proposed pitfall; proposed: a runner step that clicks by
   coordinates.
7. **Correction: a hidden region can be found by role and name** with `includeHidden: true`
   (the previous version of this record said it had no accessible name; conventions §8 still
   says so). One catch: hidden, its name also takes the trigger's `aria-hidden` semibold copy,
   so Playwright names the closed "Reply to this thread" region "Reply to this thread Reply to
   this thread" (visible, the name is right). An exact match fails, a substring match finds it.
   The spec now asserts the kept-mounted closed region itself (`includeHidden`, not exact: one
   match, hidden, the trigger's `aria-controls` is its id). The contract keeps the field inside
   it as the witness, because the runner matches names exactly. Proposed: conventions §8 says a
   hidden region is found by role and substring name with `includeHidden`, and why exact fails
   when the label has an `aria-hidden` copy.
8. **A wrapper part's content class.** `AccordionHeader` is neither an app region nor a designed
   row: a structural part whose child is another styled part. It is verbatim UI SDK (children =
   the trigger). Proposed: conventions §5 names this case.
9. **Fades beside a spring.** FF's 60ms / 40ms panel fades have no token; they are written as
   `fastExit` × 1 and × 2/3 so the tempo global and themes scale them. Proposed: say in
   conventions §4 whether a fade beside a spring derives from the tier's exit.
10. **The look provider masks the `oncePending` mutation** (Tabs gap 4, again).
11. **Observed, undocumented:** `data-index` on `AccordionItem` and `inert` on the exiting panel.
    Neither is used; not added to the contract.
12. **Hand-over: the travelling highlight and ring (R16, R17) to the shared list-highlight
    module** (decisions.md, Deferred requirements; scheduled with the Menu phase). This is FF
    design the rebuild does not have yet, not a reshape; do not implement it here.

    _What it is_ (the old `AccordionGroup`, `origin/next` `src/motion/fluid/accordion.ts`
    `attachFluidAccordionGroup` over `src/motion/fluid/fluid-hover.ts` `createFluidHover`):

    - **Hover fill travelling between rows.** One absolutely positioned fill per accordion
      (`colors.hover`, radius `shape.bg` 8px, `pointer-events: none`) springs to the hovered
      row's rect (the trigger row only, never the open panel below it: over an open panel the
      pointer clears the highlight) on the `fast` spring (`resolveSpring(root, 'fast')`: tokens
      `fast` `0.08 0`, CSS `fastSpringDuration` 100ms, `fastSpringEasing`), on a transform. It
      fades in with opacity 0 → 1 over 80ms (`{ duration: 0.08 }`) at its first rect when a new
      pointer session starts (it never slides in from a stale rect), and fades out on the `fast`
      exit (`resolveExit(root, 'fast')`, 60ms ease-out) when the pointer leaves for empty space.
      Reduced motion: position lands at once (`duration: 0`), the fade stays. A disabled item
      (`[data-disabled]`) is never lit. Keyboard focus moves the highlight too (focusin sets the
      active row; focus leaving the accordion clears it).
    - **The open tint dims to 0.7.** While the active (hovered or focused) row is a closed item,
      every open item's tint goes to opacity 0.7, and back to 1 when the pointer is on an open row
      or leaves; the change fades over 120ms (`{ duration: 0.12 }`). Tint layers enter at
      opacity 0 and fade to their target over 120ms, leave on the `moderate` exit (120ms
      ease-out); their geometry snaps (`duration: 0`) and follows the item while its panel
      animates. With `highlight="trigger"` the tint exists only for the hovered open row.
    - **The travelling focus ring.** One ring per accordion (1px solid `brand.focusRing`
      border, radius `shape.focusRing` 10px, z-index 20, 2px outside the row: `left/top − 2`,
      `width/height + 4`), shown only for `:focus-visible` focus. It appears in place (no
      fade-in on the first focus), springs between rows on the `fast` spring when focus moves,
      and fades out on the `fast` exit (60ms) when focus leaves the accordion or becomes
      non-visible (a click); a returning focus during the exit restores opacity over 80ms. The
      rebuild's per-row static `:focus-visible` outline (`accordionPartStyles.trigger`
      `outlineWidth`, 1px, `outline-offset: 0`, radius `shape.item`) is the stand-in: the module
      replaces it, keeping the forced-colors `Highlight` outline.

    _Where it plugs into the new Accordion_:

    - The surface is UI SDK's root, `[data-slot="accordion"]` (`Accordion`'s host; it has
      `display: flex; flex-direction: column`, so it needs `position: relative` for the
      layers). Rows are each `[data-slot="accordion-trigger"]` (inside
      `[data-slot="accordion-header"]`); an item is `[data-slot="accordion-item"]`, open with
      `[data-open]`, disabled with `[data-disabled]` (on item and trigger). The trigger is the
      focus target (`:focus-visible`). Nested accordions: each root owns only the triggers whose
      closest `[data-slot="accordion"]` is itself.
    - The look it replaces: the trigger's `::after` hover fill (`accordionPartStyles.trigger`)
      becomes the travelling fill, and the trigger's outline becomes the ring; the item tint
      (`itemTint`, the item's `::before`) and the row tint (`triggerTint`, the trigger's
      `::before`) stay, and the module drives only their dimmed opacity (a state attribute
      or custom property on the item, e.g. `data-dimmed` → `opacity: 0.7`, so CSS keeps the
      fade). `highlight` stays on `Accordion` (`AccordionLookContext`), not on a second root.
    - `AccordionGroup` does not come back: the module attaches to `Accordion`.

    _Old tests that covered it_ (`origin/next`, to port with the module):
    `verification/fluid/semantics.ts` "Fluid Accordion: ARIA, roving keyboard focus and
    single-open toggling" (no row lit over the disabled row; the ring layer
    `[data-slot="fluid-accordion-ring"]` appears with keyboard focus and the highlight marks the
    row `[data-fluid-hover-active]`; a mouse focus draws no ring; leaving the group clears ring
    and highlight), "Fluid Accordion: open tint follows the highlight choice" (the tint layer
    `fluid-accordion-expanded` with `item`, only on the hovered open row with `trigger`),
    "Fluid Accordion standalone items toggle from the keyboard and tint on hover", "Fluid
    Accordion releases motion work on unmount" (no `[data-fluid-layer]` left). No old test
    asserted the 0.7 dim, the ring's spring or the fill's travel frames: the module adds them
    (frames at the 5× tempo, as Tabs' indicator).

No upstream draft: no UI SDK defect was found. Open questions: none beyond Gaps 1, 3 and 5.
