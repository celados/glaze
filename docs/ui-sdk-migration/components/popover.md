# Pilot B: Popover on UI SDK

S3 pilot of the [migration plan](../plan.md#56-spikes), branch `next-pilot/popover` off `next`
(`245d0b0e`), `@ui-sdk/core` and `@ui-sdk/solid` `0.1.0-beta.1`, Solid `2.0.0-rc.21`, Chrome for
Testing (`channel: 'chromium'`), 2026-11-13. The old component is `origin/main` `de3e8d23`.

> **A record.** The conventions to follow are [conventions.md](../conventions.md), merged from
> this pilot and the [Switch pilot](switch.md). Changed since, by the integration of both pilots:
> the spring tokens are `motion.<tier>SpringDuration` / `<tier>SpringEasing` (were
> `<tier>EnterDuration` / `<tier>EnterEasing`); `partAttrs()` is replaced by `withStyleX()`
> (`src/stylex/compose.ts`), which does not parse CSS text; the local
> `tests/conformance/popover.props.ts` is replaced by the shared generated gate (which now checks
> controllers); the contract runs on the shared runner (`tests/conformance/contract.ts`), whose
> pattern check waits for the popup to be visible and focused; the leak test uses
> `tests/storybook/leaks.ts`; and `checkPattern` on `modal="trap-focus"` is recorded as a known
> problem ([upstream draft](../upstream/checkpattern-trap-focus-aria-modal.issue.md)).
>
> Task 3 (2026-11-14): the look is `src/stylex/popover.ts` (`@celados/glaze/stylex/popover`,
> `popoverStyle(options)` → `content`, `scroll`, `viewport`, `body`, `title`, `description`, and
> `popoverStyleList`), over the raw styles above; the component imports public layers only, and
> `stories/fluid/popover-composed.tsx` builds one from `primitives/*` + `stylex/*`.

## Verdict

- **The Popover is rebuilt the UI SDK way.** UI SDK's anatomy, props and callbacks are used verbatim;
  Glaze adds the surface, the scrolling body and the Fluid popup motion in CSS. No `present` state,
  positioner, presence keys or attribute observer. The panel is pixel-identical to `origin/main`:
  the screenshots of `fluid-popover--default` opened are byte-identical, and the geometry is the
  same (221×148 at 64,106; 6px gap).
- **The fluid popup look survives as CSS, with one difference you can measure.** The enter
  (the `moderate` spring as `linear()`) and the exit (the 120ms ease-out tween) follow the old
  curves to within 0.03 opacity, 0.12px and 0.0012 scaleY once the series are aligned. The CSS
  enter starts **two frames later** (27–28.5ms at 60Hz). The exit starts at most one frame later
  (0–13.5ms). Details and the full frame data are [below](#does-the-fluid-popup-look-survive-as-css).
- **No UI SDK defect blocks it.** With a Title, the title names the dialog even when the content
  carries an `aria-label`: that is the accessible-name computation, not a defect
  ([R20](#requirements-from-the-old-component)). The leak the dev build shows is Solid's dev
  attribution table, not UI SDK: production retains nothing.
- **Review round 1 (findings F1–F6) is applied** and generalized into the
  [conventions](#popup-conventions-checklist-for-the-next-popup): dynamic `styles` recipes reach the
  element, `presentation="sheet"` / `"auto"` has its own styled answer, the CSS enter is part of the
  public `motion` token contract, the props gate reads the real signatures and forbids extra keys,
  and the frame tests wait on the motion instead of on time. Details per finding are in
  [Review round 1](#review-round-1).

## Requirements from the old component

Read from `src/components/popover.tsx`, `src/motion/fluid/popup.ts`, `src/motion/fluid/springs.ts`,
`src/styles/popover-surface.stylex.ts`, the stories (`Fluid/Popover`, the `fluid-popover` fixture,
`overlay-passthrough`, `root-provider-overlays`, `nested-overlays`, `context-menu-rows`,
`pending-values`) and their specs, for what they achieve.

| #   | Requirement                                                                                                                                   | State                                                                                                                                                                                                                                                             |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | A non-modal dialog anchored to a trigger: `aria-haspopup`, `aria-expanded`, `aria-controls`; named by its title, described by its description | Met (UI SDK names and describes it itself). The old styled one needed its own title/description registration to work around Ark's id probe                                                                                                                        |
| R2  | Focus moves to the first field on open and back to the trigger on Escape, Close or trigger press                                              | Met (UI SDK `initialFocus="auto"`)                                                                                                                                                                                                                                |
| R3  | Escape, outside press and focus leaving dismiss; the Close part closes                                                                        | Met                                                                                                                                                                                                                                                               |
| R4  | Placement defaults to below, 6px gap; any side, and it flips                                                                                  | Met: `sideOffset` defaults to 6. UI SDK's `align` default is `center`, as Ark's `bottom` was. The old `strategy: 'fixed'` is moot (top layer)                                                                                                                     |
| R5  | `positioning={{ placement: 'bottom-end', gutter: 8 }}`                                                                                        | Reshaped to `side="bottom" align="end" sideOffset={8}` on the content                                                                                                                                                                                             |
| R6  | The FF surface: container radius, level +2 with the level-3 shadow, 12px body inset, max 320px wide, max height from the available space      | Met, same StyleX recipe (`popoverSurfaceStyles.frame/body`, `surfaceStyles`)                                                                                                                                                                                      |
| R7  | Raised parts inside land one level higher (surface scope theme, `SurfaceProvider`)                                                            | Met                                                                                                                                                                                                                                                               |
| R8  | Tall content scrolls inside a Glaze ScrollArea; the frame stays put                                                                           | Met (ScrollArea is still the Zag one until scroll-area migrates)                                                                                                                                                                                                  |
| R9  | `contentStyles`, `size`, `styles`, `class` on the content                                                                                     | Met                                                                                                                                                                                                                                                               |
| R10 | Title semibold ink, description muted, no heading margin                                                                                      | Met                                                                                                                                                                                                                                                               |
| R11 | Motion: unfold from the side it opens on (opacity, 4px slide, scaleY 0.96) on the `moderate` spring; leave on the 120ms exit tween            | Met in CSS; see the [motion verdict](#does-the-fluid-popup-look-survive-as-css)                                                                                                                                                                                   |
| R12 | Above the trigger, the slide reverses; beside it, no slide                                                                                    | Met (`data-side`)                                                                                                                                                                                                                                                 |
| R13 | Reduced motion keeps the fade, drops slide and scale                                                                                          | Met, and closer to the intent: the old tween still painted the hidden pose for the first enter frame and snapped to it at the start of the exit (4px, 0.96) under reduced motion; the CSS one never moves                                                         |
| R14 | Theming retunes the motion tier                                                                                                               | Met. The enter reads `motion.moderateEnterDuration` / `moderateEnterEasing` and the exit `motion.moderateExit`, all in the public `motion` group, generated by `motionTokens()`; a theme built with `motionTheme()` retunes them together ([F3](#review-round-1)) |
| R15 | `portal` to another container                                                                                                                 | Renamed: UI SDK `container`                                                                                                                                                                                                                                       |
| R16 | `PopoverAnchor` positions against another element                                                                                             | Reshaped: `anchor` on the content (element, selector, point or rect)                                                                                                                                                                                              |
| R17 | Driving it from outside: `usePopover()` + `PopoverRootProvider`, `popover().setOpen`                                                          | Reshaped: `createPopoverController()` passed as `controller`; triggers outside the root, payloads, `open()` resolves with the closing reason                                                                                                                      |
| R18 | `closeOnEscape={false}` keeps it open on Escape                                                                                               | Reshaped: `dismissible={false}` + `onDismissAttempt`, or cancel one reason in `onOpenChange(open, details)`                                                                                                                                                       |
| R19 | `onOpenChange(details)` with `details.open`                                                                                                   | Reshaped: `onOpenChange(open, details)`                                                                                                                                                                                                                           |
| R20 | `aria-label` on the content names it even with a title                                                                                        | **Dropped, by design**: the Title is referenced by `aria-labelledby`, which comes before `aria-label` in the accessible-name computation (W3C accname step 2B before 2D). Forwarded; the name belongs in the Title                                                |
| R21 | Native attributes and handlers forwarded; caller's handler first, `preventDefault()` stops the built-in                                       | Met (UI SDK's own precedence; tested)                                                                                                                                                                                                                             |
| R22 | Usable inside a modal Dialog, Drawer and the Sidebar sheet                                                                                    | Met: still on the old Zag layer, the 9 `nested-overlays` cases pass                                                                                                                                                                                               |
| R23 | A row deleted from its own open popover tears down cleanly (#235)                                                                             | Met (`menu-row-teardown`)                                                                                                                                                                                                                                         |
| R24 | A pending (async) `open` resolves into an open popover                                                                                        | Met (`pending-values`)                                                                                                                                                                                                                                            |
| R25 | `onExitComplete` / `onEnterComplete`, `lazyMount`, `unmountOnExit`                                                                            | **Dropped** (core owns presence). `onOpenChangeComplete(open)` is the replacement for the first two                                                                                                                                                               |
| R26 | The panel marker `data-fluid-popover-content`, the positioner `data-popover-positioner`, `data-placement`, `data-state`                       | **Dropped**: `data-slot="popover-content"`, `data-side`, `data-align`, `data-open` / `data-closed` / `data-ending-style`                                                                                                                                          |

New behavior from UI SDK that the old one did not have: `modal="trap-focus"`, `openOnHover`,
`presentation="sheet"` / `"auto"` (styled: [F2](#review-round-1)), trigger `shortcut`, payloads and
several triggers per root, server-rendered open content, top layer.

## Does the fluid popup look survive as CSS?

**Yes, with a later start.** The recipe is `src/styles/popup.stylex.ts` `popupMotionStyles.moderate`:
`opacity` and `transform` transition on the generated spring, the hidden pose on
`[data-starting-style]` and `[data-ending-style]`, the per-side pose from `data-side`, the
`moderateExit` tween and `ease-out` on `[data-ending-style]`, `transform-origin:
var(--transform-origin)`.

**Where the curve comes from.** `motionTokens()` (`src/motion/fluid/motion-tokens.ts`, public from
`@celados/glaze/tokens`) turns a tier into every value of the `motion` token group, the enter spring
the way `motion` turns a spring into WAAPI (`spring.applyToOptions` → `createGeneratorEasing`, then
`generateLinearEasing` at its default 10ms resolution): `moderateEnterDuration` 200ms and
`moderateEnterEasing` with 20 stops. `scripts/generate-motion-tokens.mjs` writes Glaze's defaults in
`src/styles/tokens.stylex.ts` (and the 5× review tempo theme) from the `fluidSpring` tiers through
it; `bun run lint` runs it with `--check`, so the tiers and the CSS cannot drift. A theme retunes a
tier with `motionTheme()`, the same entry ([F3](#review-round-1)).

**How it was measured.** `tests/storybook/popover-motion-record.spec.ts` (skipped unless
`POPOVER_FRAMES_OUT` is set) runs against a Storybook of `origin/main` and one of this branch, same
story (`fluid-popover--default` and `--top`), same machine. It takes one sample per frame in a
requestAnimationFrame callback (`tests/storybook/popup-frames.ts`): computed opacity, translateY
and scaleY from the matrix, the presence attributes. The clock is `performance.now()`: under DevTools
slow motion the rAF timestamp runs on the slowed animation clock (the first analysis mixed the
two; caught and fixed). One warm-up open and close first. Two repeats per configuration. The
compact frames are in [popover-frames.json](popover-frames.json).

### 1×, 60Hz

| Story, phase   | Old: first painted frame       | New: first painted frame | New: first moving frame | Best shift (new later by) | Residual max \|Δ\| after the shift (opacity / y / scaleY) | Max \|Δ\| event-aligned (opacity / y / scaleY) | Gone after Escape, old → new |
| -------------- | ------------------------------ | ------------------------ | ----------------------- | ------------------------- | --------------------------------------------------------- | ---------------------------------------------- | ---------------------------- |
| default, enter | 13.7–14.7ms, opacity 0.14–0.15 | 14.2–15.4ms, opacity 0   | 47.8–47.9ms             | 27.5ms                    | 0.015–0.021 / 0.057–0.081px / 0.0006–0.0008               | 0.467–0.470 / 1.88px / 0.0188                  | –                            |
| default, exit  | 2.6–11.9ms, opacity 1–0.88     | 0–13.9ms, opacity 1      | 31.5–34.2ms             | 11.5–13.5ms               | 0.006–0.014 / 0.024–0.055px / 0.0002–0.0005               | 0.147–0.178 / 0.71px / 0.0071                  | 128.6–134.3 → 148.8–151.5ms  |
| top, enter     | 12.8–13.8ms, opacity 0.10–0.11 | 13.6–14.5ms, opacity 0   | 47.8–49.1ms             | 25.5–28.5ms               | 0.019–0.023 / 0.074–0.094px / 0.0007–0.0009               | 0.453–0.486 / 1.95px / 0.0194                  | –                            |
| top, exit      | 5.6–10.7ms, opacity 0.97–0.90  | 2.2–10.6ms, opacity 1    | 18.1–29.4ms             | 0–9ms                     | 0.016–0.029 / 0.063–0.118px / 0.0006–0.0012               | 0.103–0.117 / 0.47px / 0.0047                  | 127.3–139.8 → 135.4–145.6ms  |

Both exits reach the hidden pose in the last painted frame (old 0.000–0.018, new 0.001 opacity)
before the panel leaves. Top runs show `+4px`, i.e. the reversed slide, in both.

**Why the enter starts two frames later.** The old tween started in the click task, so its first
painted frame was already about 14ms into the spring (opacity 0.14). Core holds
`data-starting-style` for the first frame (rAF, then a timeout), and a CSS transition starts at the
frame after that style change: two frames at opacity 0, then the same curve. This is a property of
the `data-starting-style` model plus CSS transitions, not of the easing.

**Can CSS close the gap?** Measured: an enter-only `transition-delay: -28ms` (a style injected by
the recorder, `POPOVER_FRAMES_ENTER_DELAY`) brings the best shift to 0–0.5ms and the residual to
0.004–0.037 opacity. The only frame still different is the first one (the held starting style at
opacity 0, where the old frame showed 0.10–0.15). It is not shipped: the right value depends on the
refresh rate (one held frame plus one frame), so at 120Hz −28ms would start about a frame ahead of
the old motion. **Settled:** the two-frame later enter is accepted as UI SDK's behavior; no negative
`transition-delay` ([decisions](../decisions.md#settled)).

**Is the difference visible?** At 1×, the panel shows up about 28ms later. The motion after that
matches to within 0.03 opacity and 0.12px, below what a viewer can resolve, so in a side-by-side
the shapes look the same and only the response time differs: 28ms is under the ~50ms
input-to-feedback threshold that is usually perceptible. At 5× it is
visible. When the motion is scaled 5× (durations ×5), the lag would be about 140ms of blank panel.
Under DevTools slow motion (CDP `Animation.setPlaybackRate(0.2)`, recorded too) the comparison
breaks down for a reason unrelated to CSS:

| 5× DevTools slow motion | Old                                                                                   | New                                                                                       |
| ----------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Enter                   | First moving frame at 165–180ms (wall clock), settled at 949–980ms                    | First moving frame at 45–47.5ms, settled at 862.5–863.9ms                                 |
| Exit                    | **Cut**: hidden at 235–236ms with no exit frame painted (opacity 1 until it vanishes) | **Cut**: removed at 174.6–178.7ms at opacity 0.62 (about 40% of the exit painted)         |
| Why                     | `exitFallbackMs` (exit + 100ms) is a wall-clock `setTimeout`                          | Core's fallback, `max(computed duration, remaining) + 50ms`, is a wall-clock `setTimeout` |

So in DevTools slow motion the new exit shows more of itself than the old one did. Reviewing motion
at 5× needs durations scaled through the tokens, not the DevTools playback rate: the Storybook
`tempo` global (`globals=tempo:5`) applies `.storybook/motion-tempo.stylex.ts`, every tier 5× slower,
generated by `motionTokens()`. The frame tests use it.

**What CSS does differently (named precisely).**

1. **Start time.** A CSS transition cannot start in the click task, so the enter starts two frames
   later (above). A negative `transition-delay` can compensate only for one fixed refresh rate.
2. **Close during enter.** CSS transitions reverse with the spec's _reversing shortening factor_.
   Closed 25% into the enter, the exit lasts about 25% of 120ms (30ms; measured removal at 35ms).
   The old tween replayed the full 120ms from the current pose. The CSS exit never jumps and core
   waits for it (asserted in the conformance row "Close during enter"); it is just shorter. A
   full-length exit from a mid-enter pose cannot be expressed with transitions. Keyframe animations
   cannot start from the current transitioned value either.
3. **Reduced motion.** The CSS version is opacity-only. The old one snapped the 4px/0.96 pose at
   the edges (R13).

Nothing in the old motion needs JavaScript. Point 1 is the only difference visible at 1×.

## Popup conventions (checklist for the next popup)

Menu, Select, Tooltip, Dialog and Drawer copy these. Each rule names the evidence it came from; the
ones marked **(R1)** were added by [review round 1](#review-round-1) after a defect in this pilot
proved the rule was missing.

- [ ] **Seam.** `src/primitives/<name>.ts` re-exports UI SDK's parts, controller and types for the
      component, nothing else. Only `src/primitives/**` imports `@ui-sdk/*` (tests may import
      `@ui-sdk/core/testing`). `.fallowrc.jsonc` already ignores the seam's unused re-exports.
- [ ] **Anatomy is the target component's own (R1).** Read
      `node_modules/@ui-sdk/solid/docs/components/<name>.md` ("Composition" and the first example)
      for the parts, not this file: Popover's Trigger / Content / Title / Description / Close is
      Popover's anatomy, not a generic popup anatomy (Menu has items, groups, separators and a
      sub-trigger and no Title; Tooltip has no Close). No Positioner, Portal, RootProvider or
      `use<Name>`. A part without a Glaze design (Popover's Arrow and Shortcut) gets no styled part
      and is not exported from the styled module; apps take it from UI SDK.
- [ ] **Props verbatim.** Each styled part's props are `ComponentProps<typeof Sdk.Part>`; a part
      with own keys is `Omit<ComponentProps<typeof Sdk.Part<Payload>>, keyof Own> & Own`, generic
      over `Payload`. Glaze adds only style props (`styles`, `contentStyles`, `size`) and defaults
      (Popover: `sideOffset = 6`). No retyped key, no withheld key without a reason.
- [ ] **Props gate (R1).** A type test (Popover: `tests/conformance/popover.props.ts`, until the
      shared gate checks the [same things](#props-gate)) compares the parts' **real signatures**
      (`ComponentProps<typeof Styled.Part>`) and the exported aliases with upstream's, at the
      default and at least two other `Payload` types, requires the extra keys to be exactly the
      part's own keys, checks the controller, and keeps `@ts-expect-error` negative fixtures for a
      dropped, a narrowed, a required and an added key.
- [ ] **Class and style (R1).** Every styled part forwards its recipe through
      `partAttrs(() => stylex.attrs(...), props)` (`src/components/internal/part-attrs.ts`): the
      class first, the caller's class after, and the recipe's inline custom properties merged with
      the caller's `style`, both as functions of state. Never forward `.class` alone: a dynamic
      recipe in `styles` then loses its values (F1: 420px rendered 72.6px). A Glaze part that sets
      inline style itself merges with `mergeStyle()` (ScrollArea's viewport and content).
- [ ] **Every layout-changing upstream prop has a styled answer, or is withheld with a reason
      (R1).** Accepting UI SDK's props verbatim means accepting what they do to layout. List them
      from the component's docs before styling: for popups `presentation` (`"sheet"`, `"auto"`),
      `side` / `align` (pose and origin), `container`, `keepMounted`, `openOnHover`, `modal`. Popover's
      answers: `popupStyles.presentation` keys the size on `data-presentation` (floating: 320px max
      and the measured room; sheet: full width, up to 85% of the visible viewport, bottom corners
      square, safe area) and the floating pose and motion are scoped to
      `[data-presentation="popover"]`, leaving a sheet's movement and swipe to UI SDK.
- [ ] **Placement.** `side` / `align` / `sideOffset` / `alignOffset` / `collisionPadding` /
      `anchor` on the content. Old `positioning.placement: 'bottom-end'` maps to
      `side="bottom" align="end"`, `gutter` to `sideOffset`.
- [ ] **In place.** Content renders where the root is (top layer, no portal). Apply
      `popupStyles.inPlace` (it resets inherited text properties). Clicks bubble through the DOM:
      for a popup inside a clickable or draggable row, `container` is the documented answer
      (ai-sidebar: `container={document.body}`).
- [ ] **Motion from the tokens (R1).** `popupMotionStyles.<tier>` on the content. The enter reads
      `motion.<tier>EnterDuration` / `<tier>EnterEasing` and the exit `motion.<tier>Exit`, all in the
      public `motion` group generated by `motionTokens()`, never a private variable group, so a
      theme made with `motionTheme()` retunes them. Select only `data-starting-style`,
      `data-ending-style`, `data-side`, `data-align`, `data-presentation`, `data-open`,
      `data-closed`, `data-modality` and ARIA. No `present` state, no `keepMounted` for animation,
      no observer, no JavaScript tween. The enter starts two frames after the press (UI SDK's
      starting style); no negative `transition-delay`. Reduced motion is fade-only.
- [ ] **Callbacks.** `onOpenChange(open, details)`; `details.cancel()` per reason; `dismissible` +
      `onDismissAttempt` instead of `closeOn*` flags; `onOpenChangeComplete(open)` instead of
      `onExitComplete`.
- [ ] **Accessible name.** The Title (or the component's labelling part) names the popup. An
      `aria-label` on the content does not override it (`aria-labelledby` first, accname step 2B
      before 2D); put the name in the title.
- [ ] **Stories.** One per state: fixture states (Default, Open, side variants, Tall), Placement
      (args `side` / `align`), Sides, Modal (args), Controlled, NoDismiss, Controller, InScroll,
      Nested, Native, and the matrix below (Presentation, Hover, KeepMounted, DynamicStyles,
      RetunedMotion).
- [ ] **Verification matrix (R1).** Each row is a test, not a note:

      | Row                               | Popover test                                                                |
      | --------------------------------- | --------------------------------------------------------------------------- |
      | `presentation="sheet"`            | `Presentation sheet` (full width, bottom edge, no Glaze pose; checkPattern) |
      | `presentation="auto"`             | `Presentation auto` with a mouse (popover) and on a 390×844 touch screen (sheet) |
      | Hover-opened                      | `Hover` (enter and exit frames, focus stays, crossing into the panel)       |
      | `keepMounted`                     | `KeepMounted` (hidden while closed; enter and exit play twice)              |
      | Dynamic styles                    | `DynamicStyles` (dynamic `styles` and `contentStyles`, `style` function)     |
      | Retuned motion theme              | `motion tokens` (`motionTheme()` and the generated 5× `createTheme`)        |
      | Modal `aria-modal`                | `Modal true` (`"true"`), `trap-focus` and `false` (absent)                  |
      | Collision flip                    | `Placement: with no room below` (flips to top, origin follows)              |
      | Transform origin per side / align | `Placement <side>/<align>` (facing edge; start, middle or end of it)        |

- [ ] **Tests.**
  - `tests/storybook/<name>.spec.ts`: user-observable behavior plus motion frames.
  - **No timing luck (R1).** Wait on the motion, never on a fixed time: `waitSettled`,
    `waitGone`, `waitMidFlight` (`tests/storybook/popup-frames.ts`). Sample frame shapes at the
    5× `tempo` global (durations stretched through the motion tokens), so "at least N moving
    frames" holds at any refresh rate; keep one 1× exit check measured in time against the token.
    A mutation that sets the exit duration to 0 must fail it.
  - `tests/conformance/<name>.contract.ts` (rows) and `<name>.conformance.spec.ts` (runner, leak).
  - **`checkPattern` where it applies (R1).** `checkPattern(root, pattern)` from
    `@ui-sdk/core/testing` (`tests/conformance/check-pattern.ts`) for every state whose semantics
    match a supported APG pattern. Popover: `dialog` for `modal={true}` and the sheet. Not for the
    default non-modal popover (Tab is meant to leave and close it; the pattern checks a modal
    dialog), nor `modal="trap-focus"` (no `aria-modal`, the page stays usable), nor `disclosure`
    (focus moves into the dialog). Menu: `menu`; Select: `listbox` / `combobox`; Tooltip: none.
  - The SSR hydration case in `tests/ssr/hydration`.
  - The diagnostics sweep with `GLAZE_SWEEP_ONLY=^fluid-<name>--`.
  - One mutation per claim.
- [ ] **Leak checks run on a production build only.** The dev build keeps elements alive through
      Solid's attribution table ([below](#leak-check)); the test skips itself there.
- [ ] **Catalog.** `bun run skill:generate`, then `bun run skill:check` (a required check).

## Shared popup style and motion module

What Menu, Select, Tooltip and Dialog should reuse, and what this pilot already put in place:

- **The `motion` token group** (`src/styles/tokens.stylex.ts`, generated by
  `scripts/generate-motion-tokens.mjs` through `motionTokens()`):
  `motion.{fast,moderate,slow}{EnterDuration,EnterEasing}` beside the tier data and exit times.
  Themes use `motionTheme()`. (`springTransition` in `spring-easing.stylex.ts` is gone: it was a
  second, internal variable set a theme could not reach.)
- **`src/styles/popup.stylex.ts`** (exists, one tier so far):
  - `popupStyles.inPlace`: the inherited-text reset for in-place content.
  - `popupStyles.presentation`: the panel size per `data-presentation` (floating or sheet), applied
    after the surface recipe.
  - `popupMotionStyles.moderate`: the FF dropdown and popover pose (opacity, 4px slide away from the
    anchor per `data-side`, scaleY 0.96, `--transform-origin`), enter on the tier's generated
    spring, exit on the tier's exit token with `ease-out`, reduced motion opacity-only; all of it
    only on `[data-presentation="popover"]`.
- To add:
  - `popupMotionStyles.fast` for Tooltip (FF tooltip: fade plus a short slide on the fast tier).
  - A `panel` entry for Dialog and Drawer (opacity plus scale or slide on the slow tier, with the
    backdrop on `::backdrop` or the Backdrop part's `data-ending-style`; S1 has not measured those).
  - A `submenu` variant whose origin follows `data-side="right"` (beside: no slide).
  - Shared `surface` recipes so `popoverSurfaceStyles.frame` stops being Popover-named.
  - Each entry stays a StyleX recipe the styled part applies, not a component wrapper: the parts
    stay UI SDK's.
- `src/motion/toast-stack.ts` converts springs to `linear()` at runtime on its own; it can move to
  `motionTokens()` when toast migrates.
- Menu's highlight, ring and merged-selection motion (`src/motion/fluid/menu.ts`) is not presence
  and can stay JavaScript, reading `data-highlighted` and `data-modality`. Only its open/close moves
  to this module.
- `src/motion/fluid/popup.ts` and `open.ts` still serve the components on the old layer (hover-card,
  tour, date-picker, color-picker, menu). They go when the last of those migrates.

## map/popover.json rows

Merged into `docs/ui-sdk-migration/map/popover.json`:

```json
{
	"popover": {
		"uiSdk": {
			"entry": "@ui-sdk/solid/popover",
			"docs": "node_modules/@ui-sdk/solid/docs/components/popover.md",
			"seam": "src/primitives/popover.ts"
		},
		"parts": {
			"Popover": "Popover",
			"PopoverTrigger": "PopoverTrigger",
			"PopoverContent": "PopoverContent",
			"PopoverTitle": "PopoverTitle",
			"PopoverDescription": "PopoverDescription",
			"PopoverCloseTrigger": "PopoverClose",
			"PopoverAnchor": { "to": null, "use": "PopoverContent anchor={element}" },
			"PopoverRootProvider": {
				"to": null,
				"use": "Popover controller={createPopoverController()}"
			},
			"usePopover": { "to": "createPopoverController", "kind": "reshaped" },
			"usePopoverContext": {
				"to": null,
				"use": "PopoverContent children={(state) => …} or controller reads"
			}
		},
		"props": [
			{ "part": "Popover", "from": "open", "kind": "same" },
			{ "part": "Popover", "from": "defaultOpen", "kind": "same" },
			{
				"part": "Popover",
				"from": "modal",
				"kind": "same",
				"note": "adds 'trap-focus'"
			},
			{
				"part": "Popover",
				"from": "positioning",
				"kind": "reshaped",
				"to": "PopoverContent side/align/sideOffset/alignOffset/collisionPadding",
				"rule": "placement '<side>-<align>' → side, align ('start'|'end'; none → 'center'); gutter → sideOffset; strategy dropped (top layer)"
			},
			{
				"part": "Popover",
				"from": "closeOnEscape",
				"kind": "reshaped",
				"to": "onOpenChange: details.reason === 'escape-key' && details.cancel(); or dismissible={false}"
			},
			{
				"part": "Popover",
				"from": "closeOnInteractOutside",
				"kind": "reshaped",
				"to": "onOpenChange: details.reason === 'outside-press' && details.cancel(); or dismissible={false}"
			},
			{
				"part": "Popover",
				"from": "autoFocus",
				"kind": "reshaped",
				"to": "PopoverContent initialFocus ('auto' | 'none')"
			},
			{
				"part": "Popover",
				"from": "initialFocusEl",
				"kind": "reshaped",
				"to": "PopoverContent initialFocus (element | () => element)"
			},
			{
				"part": "Popover",
				"from": "finalFocusEl",
				"kind": "reshaped",
				"to": "PopoverContent finalFocus"
			},
			{
				"part": "Popover",
				"from": "restoreFocus",
				"kind": "reshaped",
				"to": "PopoverContent finalFocus='none' for false"
			},
			{
				"part": "Popover",
				"from": "onEscapeKeyDown|onPointerDownOutside|onFocusOutside|onInteractOutside",
				"kind": "reshaped",
				"to": "onOpenChange(open, details): details.reason, details.event; onDismissAttempt"
			},
			{
				"part": "Popover",
				"from": "onExitComplete|onEnterComplete",
				"kind": "reshaped",
				"to": "onOpenChangeComplete(open)"
			},
			{
				"part": "Popover",
				"from": "lazyMount|unmountOnExit|present|immediate|skipAnimationOnMount",
				"kind": "dropped",
				"reason": "core owns presence: content mounts while open and through its exit"
			},
			{
				"part": "Popover",
				"from": "portalled",
				"kind": "dropped",
				"reason": "top layer, rendered in place; PopoverContent container moves it"
			},
			{
				"part": "Popover",
				"from": "ids|id",
				"kind": "dropped",
				"reason": "ids come from createUniqueId; an author id on a part wins"
			},
			{
				"part": "Popover",
				"from": "triggerValue|defaultTriggerValue|onTriggerValueChange",
				"kind": "reshaped",
				"to": "PopoverTrigger payload + onPayloadChange / controller.getPayload()"
			},
			{
				"part": "Popover",
				"from": "persistentElements|translations|dir|getRootNode",
				"kind": "dropped",
				"reason": "no UI SDK equivalent; direction is read from computed style"
			},
			{
				"part": "PopoverContent",
				"from": "portal",
				"kind": "renamed",
				"to": "container"
			},
			{
				"part": "PopoverContent",
				"from": "contentStyles|size|styles|class",
				"kind": "same"
			},
			{
				"part": "Popover",
				"from": null,
				"kind": "new",
				"to": "dismissible, onDismissAttempt, openOnHover, delay, closeDelay, presentation, controller, onPayloadChange, debug"
			},
			{
				"part": "PopoverTrigger",
				"from": null,
				"kind": "new",
				"to": "payload, shortcut, controller, focusableWhenDisabled"
			},
			{
				"part": "PopoverContent",
				"from": null,
				"kind": "new",
				"to": "side, align, sideOffset (Glaze default 6), alignOffset, collisionPadding, arrowPadding, anchor, container, initialFocus, finalFocus, keepMounted, children as (state) => JSX"
			}
		],
		"callbacks": {
			"onOpenChange": {
				"from": "(details) => f(details.open)",
				"to": "(open, details) => f(open)"
			}
		},
		"attributes": {
			"[data-state=\"open\"]": "[data-open]",
			"[data-state=\"closed\"]": "[data-closed] (style exits on [data-ending-style])",
			"[data-placement]": "[data-side] + [data-align]",
			"[data-fluid-popover-content]": "[data-slot=\"popover-content\"]",
			"[data-scope=\"popover\"][data-part=\"content\"]": "[data-slot=\"popover-content\"]",
			"[data-scope=\"popover\"][data-part=\"trigger\"]": "[data-slot=\"popover-trigger\"]",
			"[data-popover-positioner]": null
		},
		"withheld": []
	}
}
```

## DOM contract rows

To merge into `docs/ui-sdk-migration/dom-contract.md`. Selected by `src/styles/popup.stylex.ts`,
the specs and the conformance rows; nothing else is read.

| Part                 | `data-slot`           | State attributes                                                                                                                                                                                                    | CSS variables                                                                                                                                                                            | Glaze marks |
| -------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| `PopoverTrigger`     | `popover-trigger`     | `data-open`, `data-closed`, `data-disabled`; `aria-expanded`, `aria-haspopup="dialog"`, `aria-controls`                                                                                                             | –                                                                                                                                                                                        | none        |
| `PopoverContent`     | `popover-content`     | `data-open`, `data-closed`, `data-starting-style`, `data-ending-style`, `data-side`, `data-align`, `data-presentation`; `role="dialog"`, `aria-labelledby`, `aria-describedby`, `aria-modal`, `inert` while exiting | `--transform-origin` (read), `--available-height`, `--available-width` (read, floating), `--visual-viewport-height` (read, sheet), `--anchor-width`, `--anchor-height`, `--arrow-offset` | none        |
| `PopoverTitle`       | `popover-title`       | –                                                                                                                                                                                                                   | –                                                                                                                                                                                        | none        |
| `PopoverDescription` | `popover-description` | –                                                                                                                                                                                                                   | –                                                                                                                                                                                        | none        |
| `PopoverClose`       | `popover-close`       | –                                                                                                                                                                                                                   | –                                                                                                                                                                                        | none        |

The panel's ScrollArea keeps its own `data-slot="scroll-area*"` marks until scroll-area migrates.

## Call sites

Updated to the new API:

- `patterns/agents/ai-sidebar.tsx`: `onOpenChange(open)`, placement props, and `container` at the body.
  The panel sits in a clickable, draggable row and would otherwise bubble presses into it.
- `patterns/blocks/availability-scheduler/index.tsx`: `onOpenChange(next)`, placement props.
- `examples/studio/src/task-list.tsx`, `task-sheet.tsx`: `onOpenChange(next)`.
- Two studio popovers carry both an `aria-label` and a `PopoverTitle`, so their accessible names
  changed to the title's (R20):
  - Toolbar filter builder: "Filters" → "Filter by". "Filters" was the better name for the dialog
    (a noun, matching the "Filter" trigger), so `pages/toolbar.tsx` now titles it "Filters" and
    drops the ineffective `aria-label`.
  - Calendar overflow ("+N more"): "Tasks on Mar 4" → "Wednesday, March 4". The full date is the
    better name (the list holds events as well as tasks), so `event-calendar.tsx` is left as is.
- Stories: the `fluid-popover` fixture, `Fluid/Popover`, `overlay-passthrough-cases` (Popover case
  removed: `NoDismiss` replaces it), `root-provider-overlays-cases` (Popover case removed:
  `Controller` replaces it). `nested-overlay-cases`, `context-menu-rows` and `pending-values-probe`
  compile and pass unchanged.

Not touched, and why:

- **color-picker** has its own panel on headless Popover and Menu.
- **date-picker, tour, hover-card** import only `popoverSurfaceStyles` (unchanged).
- **date-picker-time**: no Popover import.
- **The headless layer** (`src/headless/components/popover`, `tests/headless/**`) stays until Phase 5.

## Tests (plan §5.3)

- **Kept as written, moved to `tests/storybook/popover.spec.ts`:**
  - From `verification/fluid/semantics-overlays.ts`: named dialog, focus in and back, Escape,
    outside press, Close; tall content scrolls inside the panel.
  - `overlay-passthrough` NoEscape: now NoDismiss, which also asserts the refused reasons.
- **Rewritten (mechanism → observable):**
  - "transform origin contains bottom" → `data-side="top"` plus geometry plus the sampled slide
    direction.
  - `[data-popover-positioner]` `position: fixed` → `:popover-open` and geometry on the content.
  - `PopoverRootProvider` / `popover().setOpen` → `controller`, outside triggers, `open()`
    resolving with the reason.
- **Dropped (Zag conventions UI SDK deliberately does differently):**
  - A content `aria-label` overriding the title (R20): the title's `aria-labelledby` comes first in
    the accessible-name computation, which is correct.
  - The panel staying mounted while closed (Ark presence with a sentinel): UI SDK unmounts after
    the exit. `keepMounted` exists but is not used for animation.
  - Escape being swallowed by `closeOnEscape={false}` without a report: UI SDK reports refused
    dismissals through `onDismissAttempt`.
- **New:** placement (4 sides × 3 aligns, with the transform origin, and the collision flip),
  modal / trap-focus / non-modal Tab and `aria-modal`, controlled with the reason log and an
  outside setter, controller with payloads, in-scroll-container tracking and in-place text reset,
  nested Escape and outside press, native attributes and `preventDefault()`, motion frames (enter,
  exit, top, reduced, the 1× exit time), presentation sheet and auto (mouse and touch), hover,
  `keepMounted`, dynamic styles, retuned motion themes, `checkPattern` (modal, sheet), the
  conformance rows, leak, SSR closed and open by default, the props type test.

## Leak check

`tests/conformance/popover.conformance.spec.ts` "leak" opens and closes the popover 3 times,
unmounts the story in place, forces GC through CDP, and counts detached popover elements with
`Runtime.queryObjects`. No Playwright handle is held, and waits are `waitForFunction`.

- **Production build (`storybook-static`): 0 detached nodes** at 0, 3 and 6 cycles, for the Glaze
  Popover and for a raw UI SDK Popover (probe story, not committed).
- **Dev build: one detached panel subtree per open and close, plus the trigger.** The heap
  snapshot's retainer path is `window[Symbol(@solidjs/signals/observe/attribution)]` →
  `interactionStart` → context `scopeCosts` (a `Map`) → `_devElement`. That is Solid rc.21's dev
  attribution `costs()` fold, which keeps every scope that re-ran until `enable()`/`disable()`. UI
  SDK parts re-run scopes when their attributes change; a plain `<Show>` control does not, which is
  why it looked UI SDK-specific at first. The control also showed a second harness artifact:
  `queryObjects` returns Solid's `<template>` content and the prototype objects, both now excluded.
- **Consequence:** the leak test skips itself on dev builds (it detects the attribution global) and
  runs on the static build, which is what CI serves.

## Wall-clock time per part

Agent wall clock, from file times and command logs. Budget M = 3 points (≈6 agent-hours by the
working guess).

| Part                                                                                | Time    |
| ----------------------------------------------------------------------------------- | ------- |
| Setup and reading (plan, decisions, S1, capability map, UI SDK docs, old component) | ~15 min |
| Seam, spring generator, motion recipe, styled component                             | ~7 min  |
| Call sites, gates, typecheck green                                                  | ~5 min  |
| Motion recording on both builds and analysis (incl. the slow-motion clock bug)      | ~10 min |
| Stories and `popover.spec.ts` (29 tests)                                            | ~8 min  |
| Conformance rows, runner and their debugging                                        | ~8 min  |
| Leak investigation (heap retainers, production build), SSR hydration                | ~10 min |
| Mutations (15 + type test) and fixing the 3 initial survivors                       | ~8 min  |
| Lint, dead code, diagnostics sweep                                                  | ~5 min  |
| Write-up, final verification, PR                                                    | ~30 min |
| **Total**                                                                           | ~1h 50m |

## Surprises

- **The enter's two-frame start lag** is inherent to `data-starting-style` plus CSS transitions,
  not to the easing. The curve itself matches.
- **CSS reversing shortens a close-during-enter exit.** It is correct CSS behavior, but it differs
  from the old tween.
- **Under DevTools slow motion, the rAF timestamp is on the slowed clock** while event timestamps are
  wall clock. Both old and new exits are cut by wall-clock fallback timers there.
- **Solid's dev attribution retains elements**, which makes any dev-build leak check meaningless.
- **Rendering in place inherits text properties and bubbles events** to the root's ancestors. This
  is what `popupStyles.inPlace` and the ai-sidebar `container` handle.
- **Server HTML now contains an open-by-default panel, in flow.** `popover="manual"` is set at
  bind, so before hydration the panel renders where the root sits. It hydrates in place (tested).
  Before, the Ark `Portal` rendered nothing on the server.
- **The new popover works inside the Zag Dialog, Drawer and Sidebar sheet** (all 9 nested cases),
  even though the plan dropped S2 because the two layers never coexist in a release.
- **A sheet runs scroll-driven animations as long as it is open** (`getAnimations()` lists them,
  duration `auto`): a "settled" wait counts only animations on the document timeline.
- **UI SDK's transform origin is the aligned corner**, not the anchor's center: `align="start"`
  unfolds from the facing edge's start, `"end"` from its end, `"center"` from its middle.
- **Two of my own test bugs.** A Python edit that silently matched nothing left the title
  assertions out (caught by a surviving mutation). A 0s-exit mutation survived because a
  controlled close holds the panel 5 frames at the hidden pose; `exitPlayed` now counts frames in
  motion, not frames present.

## Settled decisions

Decided by the planner after the first report; recorded in
[decisions.md](../decisions.md#settled). Not reopened by reviewers.

1. **The enter starts two frames after the press.** Accepted as UI SDK's behavior (core holds
   `data-starting-style` for one painted frame; a CSS transition starts in the frame after). No
   negative `transition-delay`: the right value depends on the refresh rate. The question whether
   core could drop the attribute a frame earlier stays [upstream](#upstream), not blocking.
2. **Reduced motion is fade-only.** No slide, no scale, the opacity transition kept.
3. **Leak checks run on production builds only.** Solid's dev attribution retains re-run scopes
   and their elements by design; the leak test skips itself on a dev build.
4. **`PopoverArrow` and `PopoverShortcut` get no styled parts** until a design exists, and are not
   exported from the styled module (`@celados/glaze/popover`); the seam keeps them for later.
5. **`container` is the documented answer for a popup inside a clickable row** (or card): it moves
   the DOM out of the row so presses do not bubble into it, while keyboard order follows the
   trigger.
6. **The Title names a popup; an `aria-label` on the content does not override it.**
   `aria-labelledby` comes before `aria-label` in the accessible-name computation (W3C accname
   step 2B before 2D). API behavior, not a UI SDK defect.
7. **`onOpenChangeComplete` replaces `onExitComplete`** in the codemod (delta has no
   `onExitComplete` usage per the census): a rename rule only.

## Props gate

`tests/conformance/popover.props.ts` is the local gate. The shared generated gate
(`scripts/generate-sdk-props-check.mjs`, built by another pilot) must perform at least these
checks, for every styled module, to match it:

1. For every styled part, compare `ComponentProps<typeof Styled.Part>` (the real signature, not
   the exported alias) with `ComponentProps<typeof Sdk.Part>`, and the exported `<Part>Props`
   alias too.
2. Every upstream key is present (`missing <key>`).
3. Every shared key has upstream's exact type, optionality included, by mutual assignability of
   `Pick<Upstream, K>` and `Pick<Glaze, K>` (`retyped <key>`), except the part's declared own
   keys.
4. The keys beyond upstream's are exactly the part's declared own keys, each present
   (`extra <key>`, `missing own <key>`); a part with no own keys has none. Withheld keys come from
   an explicit list with a reason, never by omission.
5. Generic parts are checked at the default type argument and at least two others (an object
   type and a primitive), through instantiation expressions (`typeof Part<T>`).
6. The controller factory, its return type at a non-default payload, and the exported controller
   type equal upstream's.
7. Negative fixtures (`@ts-expect-error`) prove each failure mode is caught: a dropped key, a
   narrowed key, a key made required, an added key, an own key on a part that takes none.

## Review round 1

The reviewer's findings on `164d80e6`, each reproduced first (by measurement or a failing
test), fixed for the class of problem, and kept as a regression test that a mutation breaks.

| #   | Finding                                                                                   | Fix                                                                                                                                                                                                                                      | Regression test (mutation that breaks it)                                                                                                                         |
| --- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | A dynamic `styles` recipe lost its values (420px → 148px measured; `--x-width` unset)     | `partAttrs()` forwards class and style (merged with the caller's, function of state kept) on every styled part: content, title, description. ScrollArea kept its own inline style over the body's dynamic `contentStyles`; it merges now | `DynamicStyles` (drop the style forward; keep only the user style in `mergeStyle`; drop the body's merge)                                                         |
| F2  | `presentation="sheet"` rendered a 320px box in the corner (raw UI SDK: 989px of 989)      | `popupStyles.presentation` sizes per `data-presentation`; floating pose and transitions scoped to `[data-presentation="popover"]`; the sheet's movement and swipe left to UI SDK                                                         | `Presentation sheet`, `Presentation auto` (touch), `Presentation popover/auto with a mouse` (unscope the max width; unscope the pose)                             |
| F3  | Retuning `motion.moderate` left the enter unchanged (a separate `springTransition` group) | The enter is in the public `motion` group (`<tier>EnterDuration` / `<tier>EnterEasing`), written by `motionTokens()`; `motionTheme()` builds a theme from the same entry; the drift check is `generate-motion-tokens.mjs --check`        | `motion tokens: …motionTheme()…` and `…generated createTheme (5× tempo)…` (recipe reads a literal duration; a literal easing; `motionTheme` drops the enter keys) |
| F4  | The type gate checked the aliases only and allowed extra keys                             | Real signatures and aliases, three payload types, exact extra keys, the controller; negative fixtures                                                                                                                                    | `bun run typecheck` (drop `side` from the real parameter; narrow it to `'bottom'`; add `positioning`; add `styles` to the title; re-type the controller)          |
| F5  | Stale skill catalog                                                                       | `bun run skill:generate`                                                                                                                                                                                                                 | `bun run skill:check`                                                                                                                                             |
| F6  | `aria-label` vs Title framed as a UI SDK defect                                           | Recorded as API behavior (accname 2B before 2D); upstream report removed; studio toolbar retitled "Filters"                                                                                                                              | `Native` (the title names the panel)                                                                                                                              |
| –   | Tests relied on timing (300/350ms sleeps, "3 frames then interrupt", ≥4 frames in 120ms)  | Phase waits (`waitSettled`, `waitGone`, `waitMidFlight`) and the 5× `tempo` global for frame shapes; intermediate values asserted (mid-flight opacity, slide and scale)                                                                  | Exit duration 0 fails the spec's motion tests (4) and the conformance "exit plays fully" row                                                                      |

## Upstream

**Question, not a defect: one more frame of enter latency than needed.** `animateIn` holds
`data-starting-style` for one painted frame (rAF, then a timeout). A CSS transition then starts in
the frame after that, so a CSS-animated popup shows nothing for two frames after the click, about
28ms later than a script-started animation. Measured on Popover; the frame data is in
[popover-frames.json](popover-frames.json). Would UI SDK consider removing the attribute in the
same frame's rAF (CSS still sees the starting style, which has been resolved once), or supporting
`@starting-style`?

**Question, not a defect: `checkPattern(root, "dialog")` on `modal="trap-focus"`.** The check
reports "is modal but has no `aria-modal="true"`" for a trap-focus popover, which UI SDK documents
as trapping focus while the page stays scrollable and clickable (so no `aria-modal`). Which one is
intended: should trap-focus carry `aria-modal`, or should the check treat it as non-modal?

Not reported, and why:

- The `aria-label` on content not overriding a Title's `aria-labelledby`: that is the
  accessible-name computation (accname step 2B before 2D), not a defect.
- Core's exit fallback timer is wall clock, so DevTools slow motion cuts exits. This is expected
  for a safety timer.
- The 5-frame hold of a closing panel without transitions in a controlled close is the fallback
  working as designed.

## Commands run

### Review round 1

From the worktree root, detached at `origin/next-pilot/popover` `164d80e6` merged with `origin/next`
`7d62ad4d`. Dev Storybook on 14340 (`GLAZE_REMOTE`); the static build served by wrangler on 14341
(`GLAZE_STORYBOOK_STATIC=true`).

| #   | Command                                                                                                                                                                                                                                                                                                                                         | Exit |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| 1   | `bun run worktree:setup`                                                                                                                                                                                                                                                                                                                        | 0    |
| 2   | `bun run typecheck` (5/5 programs, incl. the props gate and its negative fixtures)                                                                                                                                                                                                                                                              | 0    |
| 3   | `bun run lint` (incl. `generate-motion-tokens.mjs --check`, fmt, fallow)                                                                                                                                                                                                                                                                        | 0    |
| 4   | `bun run skill:generate`, then `bun run skill:check` (78 modules)                                                                                                                                                                                                                                                                               | 0    |
| 5   | `bun run test:stylex-vars` (111 tests, incl. motion defaults = spring constants)                                                                                                                                                                                                                                                                | 0    |
| 6   | `bunx playwright test tests/storybook/popover.spec.ts tests/conformance tests/storybook/{nested-overlays,menu-row-teardown,pending-values,overlay-passthrough,root-provider-overlays,scroll-area-fill,color-picker,date-picker,hover-card,tour}.spec.ts tests/input.spec.ts tests/fluid.spec.ts` (dev): 275 passed, 1 skipped (leak, dev build) | 0    |
| 7   | `bun run storybook:build`                                                                                                                                                                                                                                                                                                                       | 0    |
| 8   | `GLAZE_STORYBOOK_STATIC=true bunx playwright test tests/conformance/popover.conformance.spec.ts tests/storybook/popover.spec.ts` (production build, after the matrix tests were added): 58 passed, 0 skipped (leak ran: 0 detached nodes)                                                                                                       | 0    |
| 9   | `bun run test:ssr`: 198 passed                                                                                                                                                                                                                                                                                                                  | 0    |
| 10  | `bun run test:ssr:hydration`: 2 passed                                                                                                                                                                                                                                                                                                          | 0    |
| 11  | `GLAZE_SWEEP=full GLAZE_SWEEP_ONLY='^fluid-popover--' bunx playwright test -c tooling/diagnostics/playwright.config.ts`: 18 stories, 0 findings                                                                                                                                                                                                 | 0    |
| 12  | Mutation script, 15 mutations ([review round 1](#review-round-1) lists them): 15 killed (F1 ×3, F2 ×2, F3 ×3, exit 0 ×2, F4 ×5)                                                                                                                                                                                                                 | n/a  |

### First round

All from the worktree root, after rebasing on `next` `f4ada658` unless noted. `GLAZE_REMOTE`
runs used a dev Storybook on 12350 (this branch), 12351 (`origin/main`, recording only) or a static
server of `storybook-static` on 12352.

| #   | Command                                                                                                                                                                                                                                                                                                                                                                               | Exit   |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 1   | `bun run worktree:setup`                                                                                                                                                                                                                                                                                                                                                              | 0      |
| 2   | `bun run typecheck` (5/5 programs)                                                                                                                                                                                                                                                                                                                                                    | 0      |
| 3   | `bun run lint` (includes `generate-spring-easing.mjs --check`, `generate-machine-props-check.mjs --check`, `generate-native-props-check.mjs --check`, fallow)                                                                                                                                                                                                                         | 0      |
| 4   | `bunx playwright test tests/storybook/popover.spec.ts tests/conformance tests/storybook/{nested-overlays,menu-row-teardown,pending-values,overlay-passthrough,root-provider-overlays,color-picker,date-picker,hover-card,tour}.spec.ts tests/input.spec.ts tests/fluid.spec.ts` (standard config, own dev Storybook): 266 passed, 1 skipped (the leak test on a dev build, by design) | 0      |
| 5   | `GLAZE_REMOTE=true GLAZE_STORYBOOK_URL=http://127.0.0.1:12352 bunx playwright test tests/conformance -g leak` (production build)                                                                                                                                                                                                                                                      | 0      |
| 6   | `bun run test:ssr:hydration` (2 tests, incl. Popover closed and open by default)                                                                                                                                                                                                                                                                                                      | 0      |
| 7   | `GLAZE_SWEEP=full GLAZE_SWEEP_ONLY='^fluid-popover--' bunx playwright test -c tooling/diagnostics/playwright.config.ts`: 13 stories, 0 findings                                                                                                                                                                                                                                       | 0      |
| 8   | `POPOVER_FRAMES_OUT=… bunx playwright test tests/storybook/popover-motion-record.spec.ts` against 12350 and 12351, two rounds each, plus the `POPOVER_FRAMES_ENTER_DELAY=-28ms` variant                                                                                                                                                                                               | 0 each |
| 9   | `bun run storybook:build`                                                                                                                                                                                                                                                                                                                                                             | 0      |
| 10  | Mutation script (15 mutations, one per claim, each reverted): 15 killed after strengthening `exitPlayed`, fixing the scroll mutation's target, and adding the missing title assertions; the props type test killed by dropping `side`                                                                                                                                                 | n/a    |
| 11  | `bun run test:ssr`: 197 passed, 1 failed, `knockout-wheel (solidjs/solid#4241)`, an expected-rejection guard that no longer rejects; **the same failure on a clean `origin/next` checkout**, not touched here                                                                                                                                                                         | 1      |
