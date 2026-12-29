---
title: Steps restoration evidence
summary: The deleted Fluid/Steps (0b602f58^) next to the Steps pattern on UI SDK, story by story, light and dark, with every visible difference explained and the re-base decision (an ordered list with aria-current="step", not Tabs).
---

# Steps: restoration evidence

The Ark/Zag `Steps` (`src/components/steps.tsx`, `src/styles/steps.stylex.ts`,
`stories/fluid/steps.stories.tsx`, `tests/storybook/steps.spec.ts` at `0b602f58^`) is back as
the pattern [`patterns/blocks/steps`](../../../patterns/blocks/steps/index.tsx), with the stories
`Patterns/Blocks/Steps`, the spec `tests/storybook/steps.spec.ts` and the site page
`/docs/patterns/steps`. Fluid Functionalism has no stepper, so there is no FF oracle: the
evidence is the old Storybook (the static build of `0b602f58^`) next to the new one, each story
screenshotted at 1100×760, light and dark, through Playwright's Chrome for Testing.

## Re-base: an ordered list, not Tabs

UI SDK has no Steps part. The two candidates were Tabs and a list with `aria-current="step"`.

- **Tabs is the wrong model for a wizard.** WAI-ARIA's tabs pattern is a set of views the
  reader picks freely, with arrow keys moving the selection. A linear wizard refuses that: the
  old build kept `role="tab"` on every step but ignored every click and key in a linear flow, so
  a screen reader announced "tab, 2 of 3" on a control that did nothing. Tabs' own docs
  (`docs/components/tabs.md`) describe views "that share the same space", any of which can be
  chosen.
- **`aria-current="step"` is WAI-ARIA's word for this** ("the current step within a process"),
  and UI SDK uses it the same way: Timeline's Status section gives the current event of a
  process `aria-current="step"` and marks every part `data-complete`, `data-current` or
  `data-upcoming`. The pattern takes that vocabulary.
- **Timeline itself was considered and not used.** It is a list of focusable events with its own
  arrow-key navigation; a wizard's step list needs no focus stop of its own in a linear flow,
  and in a non-linear one each step is a button, which inside a Timeline event would add a
  second tab stop per step.

So the list is an `<ol>`; in a linear flow each step is text, in a non-linear one each is UI
SDK's Button. Back and Next are Glaze Buttons (`@celados/glaze/button`, `focusableWhenDisabled`),
the track is UI SDK's Progress (`role="progressbar"`, `aria-valuenow`), and the step number is
pattern state (`step`, `defaultStep`, `onStepChange`; `items.length` is the completed state).

What stays Glaze code, because UI SDK has no part for it: the step index and its bounds, the
status of each step, the panels (all mounted, the current one shown, so typed values survive
going back), the completed panel, and a hidden status line that announces the step reached.

## Stories

Old ids are `fluid-steps--*` at `0b602f58^`; new ids are `patterns-blocks-steps--*`.

| Old story     | New story     | Differences                                                                                                                                                                                                                                                                                                                                                                   |
| ------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| First         | First         | Same discs, labels, connectors, content, empty track and Back (dimmed)/Next, light and dark. The story sits centered on the preview stage instead of top-left on the old review stage (intended: the patterns' stage).                                                                                                                                                        |
| Second        | Second        | Same: ink disc on Account, ring and semibold on Workspace, muted Invite, a third of the track, Back enabled. Stage position only.                                                                                                                                                                                                                                             |
| Complete      | Complete      | Same: three ink discs, both connectors dark, the completed line, a full track, Next dimmed. Stage position only. Next is now `aria-disabled` and keeps focus instead of native `disabled` (intended: a keyboard press on Next at the end no longer drops focus to the page); the 50% look is the Button's for both.                                                           |
| Vertical      | Vertical      | Same column of discs with the connectors under their centers, the content column beside it. Stage position only.                                                                                                                                                                                                                                                              |
| Disabled Step | Disabled Step | Same states (ink Account, current Workspace, Invite dimmed to half). The list now sits in the same 480px box as the other stories, so the connectors are longer than the old story's short dashes (intended: one width for every story; the connector is `flex-grow: 1` and fills the row in both builds).                                                                    |
| Root Provider | Controlled    | The Ark controller story rebuilt as a controlled value: "Go to step 2" outside the steps moves `step`, Next asks the app through `onStepChange`. The old step labels ("Step a/b/c") are the setup flow's (Account, Workspace, Invite), the content and Back/Next show, and the bare readout "0" became the caption "On step 1 of 3" (intended: no test plumbing on the page). |

Behavior that changed with the model, none of it visible at rest:

- **Linear steps are text, not dead buttons.** They are out of the tab order and have no
  button role; the old build's `role="tab"` triggers ignored clicks. The look (no hover, default
  cursor, muted upcoming labels) is unchanged.
- **Non-linear steps are buttons, not tabs.** Tab moves between them, Enter or Space presses
  one; arrow keys do nothing. A disabled step leaves the tab order (native `disabled`).
- **The status words are UI SDK's.** `data-upcoming` replaces Zag's `data-incomplete`.
- **The panels are groups labelled by their step**, not tab panels, and are no tab stop, so
  the content's old focus ring is gone with its tab stop. A panel (and the completed content)
  takes focus only from script, with no ring: when the step moves while focus is inside the
  panel being hidden (an app's own Continue in the content), focus moves to the new panel
  instead of falling to the page. Back and Next sit outside the panels and keep their focus.
- **The list says `role="list"`.** Safari's VoiceOver drops the list role of an `<ol>` with
  `list-style: none` outside a `nav`.
- **Each panel is built once.** The body decides whether it is needed from the same resolved
  panels it renders (`children()`), so content written as a getter is not built twice: a second
  build had no server nodes to claim (`Hydration key miss`) and ran its mount effects again.
- **A hidden status line** says "Step 2 of 3: Workspace" or "All steps complete" on each move,
  and a complete step's name ends in ", completed".

## Not carried over

- `color` and `highContrast`: the color helpers are not public, and a pattern reaches the
  library only through `@celados/glaze/*`. The steps follow the region's brand (`brand.primary`,
  `brand.text`); an app recolors them with a brand theme on an ancestor or through `styles`.
- Zag's `isStepValid`, `isStepSkippable` and `onStepInvalid`: no old story or spec used them. A
  copy-in pattern gates Next in the app: with a controlled `step`, `onStepChange` decides whether to take the step.
- The compound parts (`Steps.Root`, `Steps.List`, `Steps.Trigger`, …) and `useSteps`: the
  pattern takes data (`items`) and owns the structure; a different structure is a change to the
  copied source.

## Checks

- `bunx playwright test tests/storybook/steps`: 12 scenarios (indicator states, muted upcoming,
  linear without hover, Back/Next to completion with focusable disabled ends, the complete story,
  non-linear jumps, the disabled step, keyboard in both flows, vertical geometry, controlled, and
  a Continue inside the panel moving focus to the next panel: the story Continue In Panel).
- `tests/ssr/hydration/components/steps.spec.ts`: no controls, content as getters; each panel
  is rendered once by the server, claimed by the client and mounted once.
- Screenshots of every story above, light and dark, old and new, looked at side by side; the
  site page `/docs/patterns/steps` rendered with no console errors and passed `site-check`.
