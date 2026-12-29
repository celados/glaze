# Collapsible on UI SDK

> Task 3 (2026-11-14): the look is `src/stylex/collapsible.ts` (`@celados/glaze/stylex/collapsible`,
> `collapsibleStyle(options)` → one function per part (root, trigger, label, chevron, panel, body) and `collapsibleStyleList` (options `highlight`, `size`)); the component imports public layers only, and
> `stories/fluid/collapsible-composed.tsx` builds it from the public layers.

<!--
Component card (plan §7.1) and, once the work is done, the component's record (conventions §12).
`bun scripts/migration-card.mjs collapsible` fills the derived parts; the dispatcher fills the rest
before dispatch; the implementer keeps it as the record and fills the sections marked
"Implementer". This is the only document a component PR writes.
-->

## Card (dispatcher)

| Field            | Value                                                                                     |
| ---------------- | ----------------------------------------------------------------------------------------- |
| UI SDK entry     | `@ui-sdk/solid/collapsible`                                                               |
| UI SDK docs page | `node_modules/@ui-sdk/solid/docs/components/collapsible.md`                               |
| Twin             | Switch (structure, typing); Popover (CSS enter/exit). The script's "Tabs" was a heuristic |
| Budget           | S (1 points, plan §7.3)                                                                   |
| Styled file      | `src/components/collapsible.tsx`                                                          |
| Style files      | `src/styles/collapsible.stylex.ts`                                                        |
| Motion files     | none                                                                                      |
| Seam to add      | `src/primitives/collapsible.ts`                                                           |

**Oracle** (read for what they achieve, not their structure):

- Stories: `stories/fluid/collapsible.stories.tsx`
- Tests: `tests/storybook/root-provider-navigation.spec.ts`

**Old gate entries** (dropped automatically once `map/collapsible.json` lists the export; read them
for the keys Glaze owned and why):

- `scripts/generate-machine-props-check.mjs:59: 'collapsible#Collapsible': {},`

**Legacy ledger rows** this component's rebuild removes (each file is rebuilt, moved into your
own files, or no longer coupled; `bun run migration:regen` drops its line):

- `src/components/collapsible.tsx`

**Legacy-layer files that stay** until Phase 5 (the headless layer, `src/headless/**`,
`tests/headless/**`): do not edit or remove them; their ledger lines stay.

- none

**Call sites** to update (patterns, stories, examples):

- `stories/fluid/root-provider-navigation-cases.tsx`
- `stories/previews/motion-inputs-probe.tsx`
- `stories/previews/fluid-fixture-controls.tsx`
- Found while building, not on the card: `src/components/thinking-steps.tsx` (a library
  component built on the styled Collapsible; [below](#thinkingsteps) and [Gaps](#gaps)), and the
  legacy aggregates `verification/fluid/semantics-controls.ts` and
  `verification/fluid/fixture-data-controls.ts` (the `fluid-collapsible` case)

**Known traps** (dispatcher): RootProvider cases cease to exist (UI SDK's
`createCollapsibleController()` + `controller`); the height exit is the open question Accordion
faces too (no shared helper, no coordination); content ownership of the trigger to decide by
conventions §5.

**Layout-changing props** (conventions §6), each with its answer:

| Prop               | What it does to layout                                     | Glaze's answer                                                                                                                                | Test                                                       |
| ------------------ | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `keepMounted`      | the closed panel stays in the page, `hidden`               | the `hidden` attribute wins over Glaze's `display` (UI SDK's "a class that sets display doesn't show the closed panel"); the exit still plays | spec "keepMounted: …", contract "Tab skips a closed panel" |
| `hiddenUntilFound` | the closed panel stays as `hidden="until-found"`           | findable before hydration; a match opens it without motion (UI SDK skips the starting style)                                                  | spec "hiddenUntilFound: …", hydration spec                 |
| `render`           | another element for a part (a `<section>` panel, `<h3>` …) | Glaze's classes and the padded box stay on it                                                                                                 | spec "native attributes …"                                 |
| `disabled`         | none (the trigger stays focusable)                         | the FF Button convention: 0.5 opacity, no pointer events                                                                                      | spec "disabled: …", contract                               |

## Requirements (implementer)

Read from the old `src/components/collapsible.tsx`, `src/styles/collapsible.stylex.ts`, the
accordion recipes and motion it reused (`src/styles/accordion.stylex.ts`,
`src/motion/fluid/accordion.ts`: `attachFluidAccordionContent`, `…Row`, `…Item`,
`attachFluidChevron`), its stories (`Fluid/Collapsible`: Closed, Open, ItemHighlight,
RootProvider) and tests (`verification/fluid/semantics-controls.ts` "Collapsible: …",
`tests/storybook/root-provider-navigation.spec.ts` "Collapsible.RootProvider"), for what they
achieve.

| #   | Requirement (from the old component)                                                                  | How it is met on UI SDK                                                                                                                         | Test                                                                                            |
| --- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| R1  | Disclosure semantics: a button, `aria-expanded`, `aria-controls`, Enter and Space toggle, focus stays | UI SDK                                                                                                                                          | contract (8 scenarios), `checkPattern('disclosure')` on 3 stories                               |
| R2  | A closed panel is unreachable (old: `hidden` after the exit)                                          | UI SDK unmounts it after the exit (`keepMounted`: `hidden`)                                                                                     | contract "Tab skips a closed panel", spec "keepMounted"                                         |
| R3  | FF row: as wide as its label, 12px inline padding, the chevron 10px after the label, a 16px glyph     | `trigger` / `chevron` styles on UI SDK's `<button>`                                                                                             | spec "FF disclosure"                                                                            |
| R4  | The label is muted, foreground while the row is hovered or open                                       | a StyleX marker on the trigger: `stylex.when.ancestor` on `[data-open]` and `:hover`                                                            | spec "FF disclosure"                                                                            |
| R5  | The chevron (FF chevron-right) turns 90° on the `fast` spring; stroke 1.5 → 2 and lit when open       | CSS `rotate` transition on `motion.fastSpringDuration` / `fastSpringEasing`, keyed on the trigger's `[data-open]`                               | spec "FF disclosure"                                                                            |
| R6  | A hovered row fills (`colors.hover`), 80ms in, the fast exit out                                      | the trigger's `::after`, opacity on `:hover` (behind `hover: hover`), `colorFade` in, `fastExit` out                                            | spec "highlight › a hovered row fills" (presence; the fade times are not asserted)              |
| R7  | `highlight="trigger"` (default): an open row hovered shows the open tint under the fill, FF's 120ms   | the trigger's `::before` on `[data-open]:hover`, in on `calc(moderateDuration * 3 / 4)` (0.12s), out on `moderateExit`                          | spec "highlight › a hovered row fills" (presence, computed 0.12s in and out)                    |
| R8  | `highlight="item"`: the row and its panel tinted as one block while open, FF's 120ms fade             | the root's `::before` on `[data-open]`, in on `calc(moderateDuration * 3 / 4)` (0.12s), out on `moderateExit`                                   | spec "highlight › item" (presence, computed 0.12s in and out)                                   |
| R9  | `highlight="none"`: the hover fill only                                                               | neither tint class                                                                                                                              | spec "highlight › none"                                                                         |
| R10 | The panel's height springs (fast) from 0 to its content; opacity fades in on 60ms                     | `height: var(--collapsible-panel-height)`, 0 on `[data-starting-style]`; height on the fast spring, opacity linear over `fastExit` (60ms)       | spec "motion: the height grows …"                                                               |
| R11 | Closing: height and opacity on the fast exit tween, then the panel is gone                            | 0 on `[data-ending-style]`, both on `fastExit` ease-out; UI SDK waits for the transition, then unmounts                                         | spec "motion: the height grows …", "at 1× the exit lasts its token time"                        |
| R12 | Interruptions retarget from where the panel is (old: a spring re-targeted)                            | CSS transitions reverse from the current height; UI SDK measures the reached height on a close mid-enter                                        | spec "closed mid-open", "reopened mid-close"                                                    |
| R13 | Open on mount: no enter motion                                                                        | UI SDK skips the starting style on the first paint                                                                                              | spec "open on first paint", hydration spec                                                      |
| R14 | Reduced motion (old: everything instant)                                                              | conventions §4: the fade stays, the height motion and the chevron's turn go; the panel keeps its full height while it fades out                 | spec "reduced motion"                                                                           |
| R15 | Keyboard focus rings the row (`0 0 0 1px` focus ring)                                                 | `:focus-visible` box-shadow; in forced colors a 2px `Highlight` outline (new)                                                                   | spec "keyboard focus", "in forced colors"                                                       |
| R16 | Disabled: 0.5 opacity, no pointer events (a Glaze addition)                                           | on UI SDK's `[data-disabled]`; the trigger now stays focusable with `aria-disabled` (UI SDK's documented choice)                                | spec "disabled", contract "a disabled trigger …"                                                |
| R17 | `size` pins a density step; `styles` / `class` compose on the root                                    | `sizeThemes` and `withStyleX` on the root                                                                                                       | spec "native attributes … size and styles apply"                                                |
| R18 | Native attributes and handlers reach the parts, the app's handler first                               | UI SDK's parts are the hosts; `preventDefault()` on the trigger's click stops the toggle                                                        | spec "native attributes …"                                                                      |
| R19 | `RootProvider` / `useCollapsible`: drive it from outside                                              | reshaped to `createCollapsibleController()` + `controller`; `open` / `onOpenChange(open, details)` mirror the state                             | spec "controller: …"                                                                            |
| R20 | Trigger children: any content beside an `Indicator`                                                   | reshaped: `label` (a data prop, conventions §5); the row is Glaze's. Free-form triggers use `@ui-sdk/solid/collapsible`                         | props gate (`withheld.children`)                                                                |
| R21 | `Indicator` `icon` and `rotate`                                                                       | **dropped**: no call site set them except the motion-inputs probe (which only checked that changing inputs is safe; it now toggles `highlight`) | —                                                                                               |
| R22 | ThinkingSteps keeps its look and motion                                                               | its disclosure rebuilt on UI SDK's parts (`src/primitives/collapsible.ts`), CSS on UI SDK's attributes ([below](#thinkingsteps))                | `tests/storybook/thinking-steps.spec.ts` (8 kept, 5 new "disclosure…"); comparison below        |
| R23 | Unmounting leaves nothing alive (old: "cleanup", the accordion layers removed)                        | no Glaze state or layers left (pseudo-elements, no JS)                                                                                          | spec "unmounting leaves no collapsible alive" (production), positive control                    |
| R24 | New from UI SDK: `onOpenChangeComplete`, `details.cancel()`, `keepMounted`, `hiddenUntilFound`, RTL   | UI SDK; RTL mirrors the chevron (`scale: -1 1`) and turns it `-90deg`                                                                           | spec "FF disclosure" (complete), "canceled", "keepMounted", "hiddenUntilFound", "right to left" |

## What was built (implementer)

**Files** (conventions §0): seam `src/primitives/collapsible.ts`; `src/components/collapsible.tsx`
(`Collapsible`, `CollapsibleTrigger`, `CollapsiblePanel`, `createCollapsibleController` and the
state, reason and controller types); `src/styles/collapsible.stylex.ts`; no motion module (CSS does
all of it); `stories/fluid/collapsible.stories.tsx` (11 stories) and `collapsible-cases.tsx`;
`tests/storybook/collapsible.spec.ts`; `tests/conformance/collapsible.contract.ts`; the hydration
pair `tests/ssr/hydration/components/collapsible.{tsx,spec.ts}`; the pending-values pair;
`map/collapsible.json`, `dom-contract/collapsible.json`; this record; the upstream draft
[collapsible-server-aria-controls](../upstream/collapsible-server-aria-controls.issue.md).

**Content ownership** (conventions §5): the trigger is a row Glaze designs (label and chevron, the
FF ThinkingSteps row), so it takes `label` and withholds `children` ("row structure is Glaze's;
free-form content uses `@ui-sdk/solid/*` directly"). The panel is the app's region: `children`, a
value or a function of the panel's state, inside Glaze's padded box. The root's children are the
trigger and the panel (UI SDK's).

**Withheld keys**: `CollapsibleTrigger.children` only. Own keys: `highlight`, `size`, `styles` on
the root, `label` on the trigger. `highlight` reaches the trigger through a look context (Glaze's
appearance only; the open state is read from UI SDK's attributes). The root renders through
`oncePending` (`open`).

**Exemptions**: `ssr`: the server HTML is asserted on the real server render in the hydration
spec, as Switch, Popover and Tabs do.

**Motion verdict.** The height is CSS on UI SDK's `--collapsible-panel-height` and
`data-starting-style` / `data-ending-style`, as UI SDK's docs show; no JavaScript measures anything.
**The exit plays to the end**, at 1× and at 5×, on the production build: UI SDK keeps the panel
mounted until the height transition has finished (the last painted exit frame is 3.3px of 74.5 at
1×, 0px at 5×). No draft was needed for the height exit. Frames (production build, rendered height
in px / opacity per animation frame, `S` = `data-starting-style`, `o` = open, `E` =
`data-ending-style`, repeated frames folded):

| Case                               | 1×                                                                              |
| ---------------------------------- | ------------------------------------------------------------------------------- |
| open                               | S0/0 o0/0 o41/.28 o67.2/.56 o73.2/.83 o74.7/1 o74.9/1 o74.5/1                   |
| close                              | o74.5/1 E74.5/1 E43.5/.58 E19.2/.26 E3.3/.04, gone                              |
| close mid-open                     | S0/0 o0/0 o41/.28 o67.2/.56 E67.2/.17 E39.2/0 E17.4/0 E3/0, gone                |
| open mid-close (5×, 1× ends first) | … E23.5/.32 E19.2/.26 S19.2/.26 o19.2/.31 o22.6/.37 o29.3/.42 … o74.9/1 o74.5/1 |
| reduced, open                      | S75/0 o75/0 o75/.28 o75/.55 o75/.83 o74.5/1                                     |
| reduced, close                     | o74.5/1 E74.5/1 E74.5/.72 E74.5/.44 E74.5/.17, gone                             |
| reduced, close mid-open            | S75/0 o75/0 o75/.28 o75/.55 E75/.27, gone                                       |
| reduced, open mid-close            | E74.5/1 E74.5/.72 E74.5/.44 E74.5/.17 S75/.17 o75/.44 o75/.72 o75/1 o74.5/1     |

At 1× a 60ms exit is over before a second press lands, so open-mid-close is recorded at 5× (the
`tempo` global): the exit is interrupted at 19.2px and the panel grows back from 19.2px, never
dropping to 0. At 5× the close plays 18 moving frames to 0px and the close mid-open 18 frames from
the 67.2px reached. The enter's last frames read 74.9px for a 74.5px panel: UI SDK writes the
measured height as whole pixels (75px) and the panel settles to its content once the variable is
`auto` (a 0.4px settle; recorded as `observed` in the DOM contract, not drafted).

**DOM contract rows**: UI SDK's three parts (`collapsible`, `collapsible-trigger`,
`collapsible-panel`; `data-open`, `data-closed`, `data-disabled`, `data-starting-style`,
`data-ending-style`, `--collapsible-panel-height`); `observed`: the whole-pixel height variable and
the server's missing `aria-controls`; `glaze`: the label span, the chevron svg, the fill layers as
pseudo-elements, the padded box.

**Call sites updated**: `stories/fluid/root-provider-navigation-cases.tsx` and
`tests/storybook/root-provider-navigation.spec.ts` lose the Collapsible RootProvider case (the
Controller story and spec replace it); `stories/previews/fluid-fixture-controls.tsx`,
`verification/fluid/fixture-data-controls.ts` and `verification/fluid/semantics-controls.ts`
lose the `fluid-collapsible` case (moved to this component's stories, spec and contract);
`stories/previews/motion-inputs-probe.tsx` uses the new parts (the changing input is
`highlight` now, `rotate` being gone).

### ThinkingSteps

`src/components/thinking-steps.tsx` (a library module) was built on the old styled
`Collapsible.Root` / `Trigger` / `Indicator` with the accordion attachments, and on Ark's
`Collapsible.Content`. Its disclosure is now UI SDK's Collapsible, composed directly from the seam
`src/primitives/collapsible.ts` (ThinkingSteps is a composition with its own two-line trigger, weight,
chevron spacing and panel motion, so it does not use the styled `Collapsible`):

- **Root** (`ThinkingSteps`, `ThinkingStepDetails`): UI SDK's `Collapsible`, props spread verbatim,
  through `oncePending` (`open`); `defaultOpen` stays `true` / `false`. `thinking-steps.tsx:91-131`,
  `:303-348`.
- **Trigger** (`ThinkingStepsHeader`, the details row): UI SDK's `CollapsibleTrigger` with a StyleX
  marker; the header keeps its free-form `children` (the label, default "Thinking"). `:135-160`.
- **`RowLabel`** reads the open state the UI SDK way: the semibold weight, the lit color and the
  chevron's turn and stroke are CSS on the trigger's `[data-open]` (`stylex.when.ancestor`), the
  lit state on `:hover` behind `hover: hover`. No context, no hover signal. `:43-66`.
- **Panel**: UI SDK's `CollapsiblePanel` with `keepMounted` (the steps keep their state and do not
  replay their reveal on reopen, as before; hidden once closed); the height is CSS on
  `--collapsible-panel-height` and `[data-starting-style]` / `[data-ending-style]` on the
  `moderate` spring both ways (FF CollapsePanel: bounce 0, no fade); reduced motion drops it.
  `:68-77`. `attachThinkingPanel` is gone from `src/motion/fluid/thinking-steps.ts` (it read
  `data-state` and tweened the height); the step, source and image reveals stay as they were.
- **Styles**: the recipes that select on UI SDK's attributes (`trigger`, `labelCell`, `labelText`,
  `chevron`, `panel`) are `thinkingDisclosureStyles` and `thinkingTriggerMarker` in
  `src/styles/collapsible.stylex.ts`, this component's style module, so the DOM contract holds them
  to Collapsible's vocabulary (listing `thinking-steps.stylex.ts` in `files` instead fails a gate
  self-test, [Gaps](#gaps) 10). The rest stays in `thinking-steps.stylex.ts`.

`thinking-steps.tsx` imports neither the Ark/headless layer nor `motion/fluid/accordion.ts` /
`styles/accordion.stylex.ts`, and left the legacy ledger. ThinkingSteps has no Ark coupling left.
Two of its files stay on the ledger for DOM the contracts do not list, not for Ark:
`src/motion/fluid/thinking-steps.ts` (`querySelector('[data-thinking-step-body]')`) and
`tests/storybook/thinking-steps.spec.ts` (`[data-thinking-step]`, `[data-thinking-step-body]`).

**Public props.** UI SDK's model forces the root and trigger types: `ThinkingStepsProps` and
`ThinkingStepDetailsProps` are UI SDK's `Collapsible` props (before: Ark's `Collapsible.RootProps`),
`ThinkingStepsHeaderProps` UI SDK's `CollapsibleTrigger` props (before: Ark's `TriggerProps`).
Old → new, recorded in `map/collapsible.json` (`parts`, `attributes`): `lazyMount`,
`collapsedHeight` / `collapsedWidth`, `dir`, `getRootNode`, `asChild` dropped (`asChild` → `render`);
`ids` → `id`; `unmountOnExit` has no answer (the panels stay mounted); `controller`, `render`,
`onOpenChangeComplete` new; `onOpenChange(open)` is now UI SDK's `onOpenChange(open, details)`,
which an `(open) => …` handler still fits. `size`, `styles`, `class`, `defaultOpen`, the header's
`children` and every step, source and image prop are unchanged. `[data-thinking-panel]` →
`[data-slot="collapsible-panel"]`; `[data-thinking-inner]` is gone (the panel's first child).

**Comparison with `origin/next`** (both production builds, Basic story, Chrome for Testing, per
animation frame; probe in `.scratch/compare.spec.ts`, not committed):

| What                                                                                         | Result                                                                                                                    |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Rest boxes, open / closed / reopened: header, label, chevron, panel, first step, details row | max \|Δ\| **0.000px** on every box (x, y, width, height), 1× and 5×, normal and reduced motion                            |
| Close, 1×: panel height (px)                                                                 | old 148 131.1 85.4 46.8 21.6 9.9 4.6 2.2 0.9 0.4 0.2 0 · new 148 110.6 63.6 32.5 15.6 7.0 3.2 1.4 0.6 0.2 0               |
| Open, 1×: panel height (px)                                                                  | old 0 28.7 79 110 129.9 140.2 144.4 146.4 147.3 147.7 148 · new 0 37.7 84.4 115.5 132.3 140.9 144.8 146.6 147.4 147.7 148 |
| Within 0.5px of the end, 1× (height / chevron)                                               | close old 148ms / 84ms, new 150ms / 66ms · open old 148ms / 85ms, new 149ms / 67ms                                        |
| Curve deviation at 5× (best sub-frame alignment, ≤ ±40ms): height of 148px / chevron angle   | close 0.80px / 0.87° · open 0.90px / 0.84° (new leads by 4–8ms: the old JS started a frame later)                         |
| Curve deviation at 1× (same alignment)                                                       | close 6.5px / 7.9° · open 4.4px / 6.8°: one 16.7ms frame of phase at up to 45px per frame                                 |
| Within 0.5px of the end, 5× (height / chevron)                                               | close old 698ms / 333ms, new 682ms / 315ms · open old 699ms / 334ms, new 683ms / 317ms                                    |
| Reduced motion, 1× and 5×                                                                    | both builds: 148 → 0 and 0 → 148 in one frame, the chevron 90 → 0 → 90 in one frame                                       |

The new panel is UI SDK's measured height on the generated `moderate` curve (`springCss`, the curve
motion's WAAPI spring plays), so the shapes match; the old one started its JavaScript spring one
frame after the attribute change, which is the 4–8ms lead. Rest positions are within 0.5px
(exactly equal); per-frame positions in motion are within 0.9px at 5× and differ at 1× only by that
one-frame phase.

## Mutations (implementer)

Each break was applied on the dev server, the claiming test run alone, then restored.

| Claim                                                 | Mutation                                                                                                        | Test                            | Result                                                                                                                                       |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| The exit plays the height to 0                        | drop the panel's hidden height (`[hidden]: 0`)                                                                  | motion: the height grows …      | red                                                                                                                                          |
| The height grows on the spring                        | `transition-property: opacity` only                                                                             | motion: the height grows …      | red                                                                                                                                          |
| At 1× the exit lasts its token time                   | the exit's durations `0s, 0s`                                                                                   | motion: at 1× …                 | red                                                                                                                                          |
| Closed mid-open, the exit takes over from the height  | no height transition while `[data-ending-style]`                                                                | motion: closed mid-open …       | red                                                                                                                                          |
| Reopened mid-close, it grows back from its height     | no height transition while `[data-starting-style]`                                                              | motion: reopened mid-close …    | red                                                                                                                                          |
| Reduced motion drops the height motion                | remove both reduced-motion rules (hidden height and transition property)                                        | reduced motion …                | red                                                                                                                                          |
| Reduced motion keeps the full height while fading out | drop the reduced hidden height                                                                                  | reduced motion …                | red                                                                                                                                          |
| Reduced motion keeps the fade                         | opacity 1 in the hidden pose under reduced motion                                                               | reduced motion …                | red                                                                                                                                          |
| The chevron turns 90° when open                       | open rotation `0deg`                                                                                            | FF disclosure …                 | red                                                                                                                                          |
| The label lights when open                            | drop the open/hover label colors                                                                                | FF disclosure …                 | red                                                                                                                                          |
| A hovered row fills                                   | `::after` opacity 0                                                                                             | highlight (2 tests)             | red                                                                                                                                          |
| `trigger` tints an open hovered row                   | drop `tintTrigger`                                                                                              | highlight › a hovered row fills | red                                                                                                                                          |
| `item` tints the block while open                     | drop `tintItem`                                                                                                 | highlight › item                | red                                                                                                                                          |
| Keyboard focus rings the row                          | drop the focus box-shadow                                                                                       | keyboard focus rings the row    | red                                                                                                                                          |
| Forced colors draw an outline ring                    | drop the forced outline style                                                                                   | in forced colors …              | red                                                                                                                                          |
| Disabled looks disabled                               | drop the disabled opacity                                                                                       | disabled …                      | red                                                                                                                                          |
| The padded box keeps FF's insets                      | drop `paddingTop: 4`                                                                                            | FF disclosure …                 | red                                                                                                                                          |
| Native attributes reach the trigger                   | drop the trigger's `{...rest}`                                                                                  | native attributes …             | red                                                                                                                                          |
| Panel children may be a function of state             | ignore the function                                                                                             | native attributes …             | red                                                                                                                                          |
| RTL: the chevron turns `-90deg`                       | drop the RTL rotation                                                                                           | right to left …                 | red                                                                                                                                          |
| RTL: the chevron is mirrored                          | drop the RTL scale                                                                                              | right to left …                 | red                                                                                                                                          |
| The controller and `open` reach UI SDK                | drop the root's `{...rest}`                                                                                     | controller: …                   | red                                                                                                                                          |
| `size` pins a density step                            | drop `sizeThemes[props.size]`                                                                                   | native attributes …             | red                                                                                                                                          |
| `styles` compose on the root                          | drop `props.styles`                                                                                             | native attributes …             | red                                                                                                                                          |
| A pending `open` does not rebuild the app's component | remove `oncePending` (production build)                                                                         | pending-values/collapsible      | **green**: the look context's provider between the helper and UI SDK's root absorbs the read, as in Tabs; the helper stays by conventions §2 |
| At 1× the exit lasts its token time (both bounds)     | inject `[data-slot=collapsible-panel][data-ending-style] { transition-duration: 0.6s }` (the review's mutation) | motion: at 1× …                 | red: computed `0.6s`, expected `0.06s, 0.06s` (before this fix it passed)                                                                    |
| … the measured exit has an upper bound                | inject `transition-delay: 0.1s` on the same selector (the computed duration still reads right)                  | motion: at 1× …                 | red: 162ms measured, at most 93.2ms allowed (60ms + 2 frames)                                                                                |
| The tints fade in on FF's 120ms                       | `tintIn` back to plain `moderateDuration`                                                                       | highlight › …                   | red (2 tests): computed `0.16s`, expected `0.12s`                                                                                            |

ThinkingSteps' disclosure (`tests/storybook/thinking-steps.spec.ts`, dev server, each break alone, then restored):

| Claim                                                | Mutation                                                | Test                                   | Result                                 |
| ---------------------------------------------------- | ------------------------------------------------------- | -------------------------------------- | -------------------------------------- |
| The 1× close lasts the moderate spring's time        | inject `transition-duration: 2s` on the ending panel    | disclosure motion: at 1× …             | red: computed `2s`, expected `0.2s`    |
| … the measured close has an upper bound              | inject `transition-delay: 0.1s` on the ending panel     | disclosure motion: at 1× …             | red: 311.7ms measured, at most 233.4ms |
| The chevron turns 90° while open                     | open rotation `0deg`                                    | disclosure: the label takes … ; motion | red (2 tests)                          |
| The label takes the semibold weight while open       | open weight `font.normal`                               | disclosure: the label takes …          | red                                    |
| The panel's height moves (closes to 0, opens from 0) | the hidden pose keeps `var(--collapsible-panel-height)` | disclosure motion (2 tests)            | red                                    |
| Reduced motion drops the height motion               | `transitionProperty: 'height'` under reduced motion     | disclosure, reduced motion …           | red                                    |
| A hovered row fills                                  | `::after` opacity 0                                     | disclosure: the label takes …          | red                                    |

Keyboard, `aria-expanded` and `aria-controls` are UI SDK's (no Glaze line provides them); the
disclosure test asserts them against the panel's `id`.

The conformance scenarios assert UI SDK's documented behavior, which no Glaze line provides;
they are not mutated here.

## Commands (implementer)

After the review fixes, on `origin/next` 15880a7e merged in (merge commit, no conflicts).

| Command                                                                                                                                                                           | Exit | Counts                                                                                                       |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------ |
| `bun run migration:regen`                                                                                                                                                         | 0    | ledger 300 files (`thinking-steps.tsx` left it)                                                              |
| `bun run typecheck`                                                                                                                                                               | 0    | 5/5 programs                                                                                                 |
| `bun run lint`                                                                                                                                                                    | 0    | registry 5 rebuilt components, DOM contract clean, ledger 300 (112 importers), dead code none                |
| `bun run test:stylex-vars`                                                                                                                                                        | 1    | 197 passed, 1 failed: the migration-card self-test that reads ThinkingSteps' old coupling ([Gaps](#gaps) 13) |
| `bun run skill:check`                                                                                                                                                             | 0    | 78 modules                                                                                                   |
| `bunx playwright test tests/storybook/collapsible.spec.ts tests/conformance/collapsible.contract.ts tests/storybook/pending-values/collapsible.spec.ts` (dev)                     | 0    | 32 passed, 2 skipped (the leak checks, production only)                                                      |
| `bunx playwright test tests/storybook/thinking-steps.spec.ts` (dev)                                                                                                               | 0    | 13 passed                                                                                                    |
| `bun run storybook:build`                                                                                                                                                         | 0    |                                                                                                              |
| `GLAZE_STORYBOOK_STATIC=true bunx playwright test` the same three, `tests/storybook/pending-values.spec.ts`                                                                       | 0    | 36 passed                                                                                                    |
| `GLAZE_STORYBOOK_STATIC=true bunx playwright test tests/storybook/thinking-steps.spec.ts tests/storybook/root-provider-navigation.spec.ts tests/storybook/fluid-controls.spec.ts` | 0    | 25 passed                                                                                                    |
| `bun run test:ssr`                                                                                                                                                                | 0    | 201 passed                                                                                                   |
| `bun run test:ssr:hydration`                                                                                                                                                      | 0    | 13 passed (the Tabs spec's fix arrived with the merge)                                                       |
| `GLAZE_SWEEP_ONLY='^fluid-collapsible--' bun run test:diagnostics`                                                                                                                | 0    | 11 stories, 0 findings                                                                                       |
| `GLAZE_SWEEP_ONLY='^fluid-thinkingsteps--' bun run test:diagnostics`                                                                                                              | 0    | 7 stories, 0 findings                                                                                        |
| `git diff --name-only origin/next`                                                                                                                                                | 0    | 32 files: this component's, its call sites (ThinkingSteps included) and generated files                      |

## Gaps

1. **The card missed a library call site.** `scripts/migration-card.mjs` lists call sites in
   `stories/`, `patterns/` and `examples/` only; `src/components/thinking-steps.tsx` imports
   `./collapsible` and broke the typecheck. The card should list `src/**` importers of the module
   too. Evidence: `bun run typecheck` after the first rebuild (TS2339 in `thinking-steps.tsx`).
2. **ThinkingSteps' disclosure is on UI SDK; the Accordion merge no longer collides.**
   `thinking-steps.tsx` composes `src/primitives/collapsible.ts` directly and imports neither
   `motion/fluid/accordion.ts` nor `styles/accordion.stylex.ts`, so the parallel Accordion rebuild
   may delete them. `scripts/generate-machine-props-check.mjs` still lists `'thinking-steps':
   'agent disclosure list on Ark Collapsible'` in its composition table; the reason is stale (no
   Ark root is rendered any more) and the entry can go in a harness change (not edited here: a
   gate). ThinkingSteps' remaining ledger lines (`src/motion/fluid/thinking-steps.ts`,
   `tests/storybook/thinking-steps.spec.ts`) are its own step attributes
   (`data-thinking-step`, `data-thinking-step-body`), which no DOM contract lists; they go when
   ThinkingSteps gets a contract of its own.
3. **Upstream defect (drafted)**: an open collapsible's server HTML has no `aria-controls` on the
   trigger; the client adds it at hydration. Reproduced on raw `@ui-sdk/solid/collapsible`
   0.1.0-beta.1. Draft: [upstream/collapsible-server-aria-controls.issue.md](../upstream/collapsible-server-aria-controls.issue.md),
   not filed. The hydration spec asserts the gap so it fails once upstream fixes it. For
   "Upstream defects (drafted)" in decisions.md.
4. **The height exit is settled for CSS** (for decisions.md "Exits not yet measured: … height or
   width exits such as accordion panels"): UI SDK waits for a height transition on
   `[data-ending-style]` and unmounts after it; close mid-enter starts from the reached height
   (UI SDK writes it to the variable), reopen mid-exit grows back from where it was. Frames above.
   No observer, no JavaScript. Accordion faces the same question; nothing shared.
5. **A possible shared style, kept local** (dispatcher's call): the panel height recipe
   (`height: var(--<name>-panel-height)`, 0 on the starting and ending styles, fast spring in and
   fast exit out, reduced motion keeping the full height while fading) is what Accordion's panel
   needs too, with another variable name. It is local to `collapsible.stylex.ts`; whether it
   belongs in `src/styles` is for the dispatcher after both land.
6. **Upstream precision note (observed, not drafted; no local compensation)**:
   `--collapsible-panel-height` is written as whole pixels while the panel animates
   (`--collapsible-panel-height: 75px` for a panel whose content is 74.5px), so an enter overshoots
   to about 74.9px and then steps down by about 0.39px in the last frame, when UI SDK sets the
   variable to `auto`. ThinkingSteps shows the same (step body 67.5px, rounded target 68px). Recorded
   in `dom-contract/collapsible.json` `observed`. A fractional measurement upstream would remove
   the step.
7. **Timing tokens in specs**: `motionTokens()` needs the tiers, and the spec cannot import
   `fluidSpring` from `src/motion/fluid/springs.ts` (it imports the StyleX token module, which
   throws outside the compiler). Popover's spec restates the tiers; this one does too. A
   compiler-free export of the default tiers would let specs derive timing without a literal.
8. **Fluid Functionalism literals as token ratios** (conventions §4, for the dispatcher to promote
   one that recurs): the `item` and `trigger` tints fade in on FF's 120ms as
   `calc(moderateDuration * 3 / 4)` (`tintIn` in `src/styles/collapsible.stylex.ts`; computed
   `0.12s` at 1×, asserted in "highlight › …") and out on `moderateExit` (0.12s, FF's exit).
   Before the review they faded in on `moderateDuration` (160ms), a rounding conventions §4 now
   disallows. The panel's opacity fades in on `fastExit` (60ms), FF's 0.06 exactly, no ratio.
9. **Tabs' hydration spec is timing-bound and fails under local parallel load.** Resolved on
   `next` (#362): after the merge the suite passes at the default worker count. Kept for the record.
   `tests/ssr/hydration/components/tabs.spec.ts` samples the indicator for 40 animation frames
   from page load (`addInitScript`) and requires one with a box; hydration of the shared page
   lands at frame 20–35 here with or without the Collapsible fixture (measured: 20, 21, 28 with
   it; 23, 24, 35 without). At the local default of 10 workers the full suite failed that check
   in 5 of 6 runs with this fixture and 0 of 2 without; with `--workers 1` or `2` (CI) it passes.
   Not edited (another component's file). The spec should start counting at hydration
   (`'hydrationFixture' in window`), not at load, or wait for the first box.
10. **The DOM-contract self-test hard-codes the `files` it copies.** `scripts/migration-lints.test.mjs`
    ("DOM contract: the generated files are fresh in the repo, stale after a change") copies the
    contract directory and a fixed list of Popover's and Switch's `files` into its fixture, so a new
    `files` entry in any contract fails `bun run test:stylex-vars` ("files lists … which does not
    exist"). Listing `src/styles/thinking-steps.stylex.ts` there is how ThinkingSteps' recipes would
    naturally join Collapsible's vocabulary; instead they are `thinkingDisclosureStyles` in
    `src/styles/collapsible.stylex.ts`. The self-test should copy every contract's `files`.
11. **ThinkingSteps' public props now follow UI SDK** (forced by its model): old → new in
    [ThinkingSteps](#thinkingsteps) and `map/collapsible.json` (`parts`, `attributes`). For the
    downstream codemod: the same rewrites as Collapsible's root and trigger.
12. **Timing assertions bound both sides.** The 1× exit checks (Collapsible and ThinkingSteps)
    assert the computed `transition-duration` and the measured exit within one frame below and two
    above the token, at the median frame interval measured in the test. A pattern the shared test
    rules could name: a duration check without an upper bound passed with a 10× injected duration.
13. **A gate self-test reads the old ThinkingSteps coupling from the repository.**
    `scripts/migration-lints.test.mjs` ("migration-card fills every placeholder from the
    repository", its `renderCard('collapsible', repo)` block) asserts that Collapsible's card lists
    `src/components/thinking-steps.tsx` as a call site composing Collapsible "through the headless
    component". This PR removes exactly that coupling (review item 1), so `bun run
    test:stylex-vars` fails 1 of 198 on this branch. Not edited (a gate self-test) and not satisfied
    by a fake import: the self-test needs another live example (a `src/` file that still reaches a
    component through its headless layer) or a fixture.
14. **The ledger's per-file coupling count went down for ThinkingSteps** (#362's rule):
    `thinking-steps.tsx` 0, off the ledger (2 at `origin/next`, both imports of the old layer; 3 on
    the reviewed head);
    `tests/storybook/thinking-steps.spec.ts` 13 (15 at `origin/next`; unowned, so UI SDK's slots
    and attributes count against it too): the spec reaches the panel through the header (its next
    sibling, `aria-controls` asserted) and reads the exit from `aria-expanded`, not
    `data-ending-style`; `src/motion/fluid/thinking-steps.ts` 1 (`data-thinking-step-body`; 6 at
    `origin/next`: `data-state` three times, `data-fluid-accordion-item`, `data-thinking-inner`).
