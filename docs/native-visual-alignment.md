---
type: Plan
title: Native component visual alignment
status: completed
description: >
  Batch checklist for completing components without a mature beUI visual source,
  using Ark styled demos or shadcn anatomy with Glaze tokens and beUI motion.
---

# Scope and completion rule

Scope is the 25 entries in native inventory (removed 2026-10-07; Git history),
not every component importing solid-ark. Existing beUI ports (including Select,
Checkbox, Radio, Switch and sliders) retain their source designs. A native component
may be retained after review; a change is not required merely to check a box.

Ark owns behavior. Each item picks a concrete styled reference; Glaze owns final
tokens, geometry and motion. See [provenance](provenance.md#native-expansion-design-references).
Do not replace Ark with React/Radix/Base UI or import an additional styling runtime.

Check an item only after inspecting its reference, implementing or explicitly retaining
its presentation, reviewing rendered light/dark and relevant interaction states, and
passing focused regression tests. Record evidence below. Existing inventory `verified`
labels do not count as this visual acceptance. Screenshots compare states; default-only
or computed-style-only checks do not qualify a component. Upstream comparisons guide
adaptation, not a claim of zero-pixel parity after intentional token/motion changes.

# Checklist

## Reported visual regression — release blocker

- [x] Border Beam — Libraries.dev paint engine with Glaze interactive composition; themed, visible surface focus verified for pointer/keyboard and light/dark, preserving glow/motion. This previously reported defect is required in addition to the 25 native components.

## Batch 1 — specialized pickers

- [x] DatePicker — shadcn Calendar/DatePicker + Ark date-picker demo; day/month/year, today, selection/range, disabled dates, focus, open/exit, narrow viewport.
- [x] DateInput — Ark date-input demo; empty/filled segments, focus, readonly/disabled/invalid, locale.
- [x] ColorPicker — Ark color-picker demo; swatch, channels, alpha, focus, popover, disabled.
- [x] AngleSlider — Ark angle-slider demo; dial/value/marker alignment, drag/keyboard, disabled, reduced motion.

## Batch 2 — editing and form composition

- [x] Field — shadcn Field/Input + existing Glaze Input; labels, helper/error, focus, disabled/readonly.
- [x] Fieldset — shadcn Field group + Ark fieldset demo; legend, spacing, inherited state.
- [x] NumberInput — Ark number-input demo + Glaze Input; steppers, value, bounds, focus/error/disabled.
- [x] PasswordInput — Ark password-input demo + Glaze Input; reveal control, focus/error/disabled.
- [x] TagsInput — Ark semantics + beUI Multi Select field shape + shared Glaze chips; wrap, edit, selected tag, removal, focus/error/disabled.
- [x] Editable — Ark editable demo; preview/edit/commit/cancel, focus, readonly/disabled.

## Batch 3 — selection and feedback

- [x] Toggle — shadcn Toggle + Glaze Button; pressed/hover/focus/disabled, press motion.
- [x] ToggleGroup — shadcn ToggleGroup; single/multiple selection, orientation, focus/disabled.
- [x] SegmentGroup — Ark segment-group demo + beUI Tabs; indicator geometry, interruption, focus/disabled.
- [x] RatingGroup — Ark rating-group demo; empty/full/half, hover, focus/readonly/disabled.
- [x] Clipboard — Ark clipboard demo + Glaze Button; copy/success/error presentation, focus.

## Batch 4 — navigation and floating surfaces

Use the accepted DatePicker surface as the local floating-surface baseline.

- [x] HoverCard — shadcn HoverCard; trigger, surface/arrow, enter/exit and close interruption.
- [x] NavigationMenu — pinned shadcn NavigationMenu; panel structure, active/focus, directional transition.
- [x] Collapsible — shadcn Collapsible; trigger, open/closed content, indicator, interruption.
- [x] Steps — Ark steps demo; current/complete/upcoming, connectors, content and navigation.
- [x] TableOfContents — Ark toc demo; nesting, active/focus, long labels, scroll ownership.
- [x] Tour — Ark tour demo; anchored card, title/body/actions/progress, overlay and exit.

## Batch 5 — status and data foundations

- [x] Avatar — shadcn Avatar; image/fallback, sizes, group-consumer consistency.
- [x] Progress — shadcn Progress + Ark circular progress; determinate/indeterminate, reduced motion.
- [x] Pagination — shadcn Pagination; current/disabled/ellipsis, compact viewport.
- [x] ScrollArea — shadcn ScrollArea; axes, thumb/track, hover/drag, overflow disappearance.

## Release gate

- [x] All 25 native components and Border Beam accepted with evidence; no unresolved visual blockers.
- [x] Related beUI consumers unaffected; public discovery remains current.
- [x] Lint, typecheck, build, focused/full relevant Chrome suites and render-tool self-tests pass.
- [x] Packed consumer verification passes; changes and provenance committed.
- [x] Publish through [publishing workflow](publishing.md), verify registry artifact and consumer installation.
- [x] Record version, commit, verification scope and remaining intentional differences.

# Batch evidence

## Batch 1 — accepted

- DatePicker: grouped 44px input, 316px surface, 36px days/40px month-year targets,
  continuous range, distinct today/focus/selected states. Stable date keys in the
  Explorer fix lost keyboard focus caused by remounting fresh date objects.
- DateInput: retained Ark-style segmented anatomy and Glaze control. Unified focus/error
  treatment and disabled opacity; literal separators must not be dimmed simply because
  Ark marks noninteractive literals `data-disabled`.
- AngleSlider: retained after comparing Ark's dial/range/thumb/value composition and
  inspecting the Glaze light/dark focused/disabled states. Existing shared glide is intentional.
- ColorPicker: improved panel spacing, selected swatch and gradient-thumb contrast;
  light/dark focus and disabled captures reviewed, channel/alpha behavior retained.
- Evidence: visual tests and their checked-in
  `native-picker-visual.spec.ts-snapshots/` images. Baselines are system Chrome 153 on
  macOS, default palette, fixed calendar date 2026-09-22. Exact pixel comparison
  (`threshold: 0`, `maxDiffPixels: 0`); these are reviewed Glaze baselines, not upstream parity.
- Latest run: 5 visual tests passed without updating baselines; 6 advanced behavior
  tests passed. Broader expansion design run: one existing TableOfContents
  `STRICT_READ_UNTRACKED` warning fails its console-cleanliness test. Track this as a
  batch-4/release blocker; do not suppress diagnostics. Lint, typecheck and build passed.

## Batch 2 — accepted

- Field/Fieldset: retained the existing Glaze Input composition after reviewing
  shadcn Field hierarchy and Ark fieldset anatomy. The grouped settings form checks
  label/helper/error spacing, inherited disabled/readonly state and native submission.
- NumberInput: retained the 44px pill with opposing steppers rather than copying Ark's
  stacked arrows. This intentionally matches Glaze Input; bounds, reset, negative/empty
  values and disabled steppers remain covered by behavior tests.
- PasswordInput: retained its input/reveal/helper composition after reviewing Ark's
  styled demo. Captures cover masked, revealed/focused, error and disabled states.
- TagsInput: aligned label/focus/error treatment, centered wrapping chips, made keyboard
  selection visible and kept remove icons legible on reversed selection colors.
- Editable: aligned typography, 36px actions and focus treatment; disabled styling
  targets Ark's area/buttons, since its root does not expose `data-disabled`.
- Evidence: form visual tests, 32 macOS Chrome
  baselines, plus `foundations-form`, `expansion-basic` and `expansion-navigation` suites.
  Combined with the batch-1 visual suite: **28 tests passed**, without updating snapshots.
  Lint, typecheck and production build passed (existing large-chunk warning remains).
  Render-check self-tests: 6 passed, 1 optional compiled-fixture test skipped;
  discovery check passed for 135 public modules.
- Test corrections: screenshot thresholds now live in `playwright.config.ts`.
  `expect.configure({ toHaveScreenshot: ... })` was unsupported and did not establish
  exact comparisons; both batches were rerun with the supported zero-tolerance config.
  TagsInput tests type real key events after cancel instead of using `fill()` to bypass
  Ark's highlighted-tag transition. Baseline generation alone is not acceptance.

## Border Beam — accepted

- Reproduced the native blue textarea/search outline before changing styles; both new
  focus tests failed on the original implementation. Focus now belongs to the rounded
  composer/search surface; keyboard-only controls retain visible themed focus rings.
- The Libraries.dev paint engine is unchanged. Ten light/dark pointer/keyboard captures
  in `border-beam-focus.spec.ts-snapshots/` were reviewed and passed unchanged, together
  with four fidelity tests covering moving glow, reduced motion and resource disposal.

## Batch 5 — accepted

- Avatar retained after shadcn reference review: Glaze 28/40/56px sizes and MessageAvatar
  28px are intentional. Image/fallback and failure recovery remain legible in both themes.
- Progress retained: themed linear/circular anatomy, known/unknown/completed states,
  and a visible static reduced-motion fallback. This extends shadcn's linear-only example.
- Pagination now keeps its navigation on one row. The Explorer composition hides only
  its redundant first/last shortcuts at narrow widths; the library does not silently
  remove consumer-provided controls. Current/disabled/ellipsis states stay distinct.
- ScrollArea retained after both-axis overflow, hover and real pointer drag inspection;
  compact content removes both tracks and resets offsets.
- Evidence: `native-foundations-visual.spec.ts`, 20 reviewed light/dark captures, four
  tests passed without baseline updates on the initial candidate. With the published
  Solid Ark dependency, two native Select captions moved one raster pixel in the
  narrow Pagination capture; the full images were compared, those baselines were
  accepted, and all four tests passed again without updates. Existing foundations
  status/data: six passed.

## Release acceptance

All 25 native components and Border Beam have passed focused visual and behavior
review. Glaze 0.4.5 was built and released with the published Solid Ark 0.4.1;
full, packed-consumer and production checks passed as recorded below.

## Batches 3–4 — accepted portions

- Toggle/ToggleGroup retain beUI primary selection, pill geometry and press motion.
  Light/dark captures cover keyboard focus, pressed/disabled, single/multiple and vertical.
  SegmentGroup retains the beUI sliding indicator; interruption converges to the selected
  item and reduced motion snaps. Two selection visual tests passed unchanged; the existing
  basic/design suites cover values, keyboard and motion rather than only screenshots.
- HoverCard adopts the DatePicker layered shadow and 16px padding. NavigationMenu and
  Collapsible are retained after reference and state review. Steps now separates outlined
  current from filled completed indicators/connectors. Tour adds progress text and clearer
  primary/back actions, with room for its close control.
- Evidence: 30 reviewed light/dark navigation captures, four visual tests passed unchanged.
  Two additional tests hold a real exit frame at 60ms and reopen HoverCard/Collapsible
  before removal. The combined navigation/feedback/button-cleanup run passed 17 tests.
  The TableOfContents diagnostic was cleared by the later upstream fix below.

## Batches 3–4 — final acceptance

- RatingGroup: the upstream first-pointer-entry fix makes hover preview visible on
  all five items; Glaze's `data-highlighted` color now follows the preview instead
  of a competing checked or hover rule. Light/dark captures cover half, higher/lower
  hover, leave, keyboard and disabled states. The half-step behavior test explicitly
  clicks the right half for a full fifth star.
- Clipboard: upstream exposes current-write failures through `onError`; Glaze shows
  a persistent, accessible failure message and manual-copy fallback. Light/dark
  captures cover rest, copied and rejected states, then verify a successful retry.
- TableOfContents: upstream now preserves consumer-owned children across dynamic
  style updates without a `STRICT_READ_UNTRACKED` diagnostic. Glaze uses its public
  `styles` prop; long depth-three labels wrap on a narrow viewport in both themes.
- Evidence: `native-selection-visual.spec.ts` passed four exact-snapshot tests
  without baseline updates; `expansion-basic` and `expansion-navigation` passed
  their focused interaction checks, including scroll ownership. Upstream Solid Ark
  passed 43 unit, 74 development Chrome, 13 production Chrome, three development SSR
  and three production SSR tests. Final dependency and release results are below.

## Final suite follow-up

The first full 209-test Chrome run passed 205. Citations' streamed third source and
Bubble Slider's reduced-motion tilt each passed an isolated rerun; Bubble Slider's
reduced-motion spring was also corrected. The narrow Pagination Select captions were
the only changed pixels in two snapshots and are documented above. All four previously
failing cases then passed three consecutive no-update runs each (12 checks). The
final Glaze 0.4.5 source using published Solid Ark 0.4.1 passed the full 209-test
Chrome suite, all six required render-tool self-tests, lint, typecheck, production
build and discovery check. The production-preview release suite passed 20 Chrome
tests; packed vanilla and Solid consumers passed typecheck, build and browser
checks, with Solid dev/preview SSR and StyleX HMR verified. The release pipeline's
five planning tests and the 82-entry inventory check passed. The optional compiled
Fluid Slider fault-injection fixture also passed after its test read the selected
Explorer URL instead of assuming port 4310 (seven of seven render-tool tests).

## 0.4.5 release receipt

- Source: Glaze commit `bab657a6e82a7c6c2efb7520d763f99520d94711`; upstream
  Solid Ark 0.4.1 source commit `0101bb8cf12205c49f74c474ae1c9457f11bd208`.
- [Release workflow](https://github.com/celados/glaze/actions/runs/35813444830)
  succeeded. It passed the Linux production Chrome release suite, packed vanilla
  and Solid consumers, registry exact-version consumers and live Worker smoke tests
  (11 Chrome tests). The registry latest is `@celados/glaze@0.4.5`, with artifact
  integrity `sha512-JZLsylN+G/eiF5f4BFEmsYNMtwsRm3YwbDrAHJ0c5gLbJdcTkWr5+at4dr/TDoNYvbat7Uvqvtrld9b+61MynQ==`.
- [Explorer](https://glaze.dev.celados.com) deployed Worker
  version `0eb304fa-2b12-4bd9-a01f-e260de8333b2`. A separate macOS Chrome
  check on the live site passed two Border Beam focus captures and three Explorer
  SSR/navigation/clipboard checks.
- Intentional Glaze adaptations remain: the NumberInput keeps opposing pill
  steppers, Avatar and Progress use Glaze sizes/tokens, and the Explorer hides
  redundant Pagination first/last shortcuts only on narrow screens. Motion follows
  beUI timing rather than claiming upstream pixel parity. The two accepted native
  Select caption raster shifts are recorded under Batch 5. Exact screenshot baselines
  target system Chrome 153 on macOS; CI additionally checks production behavior on
  Linux. No visual blocker remains.
- GitHub Actions could not upload optional run artifacts because its artifact
  storage quota was full. The release job and all blocking verifications succeeded;
  registry and Worker receipts remain in the run logs.
