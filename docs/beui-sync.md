---
type: Reference
title: beUI September 2026 component synchronization
description: Source revision, public APIs and intentional adaptations for Glaze 0.5.0.
status: active
---

# Source and scope

This update uses [beUI efbd54a](https://github.com/starc007/ui-components/tree/efbd54a98000ba430e701db8ce77994417159f24),
observed September 27, 2026. The original `04d6f76` baseline remains the historical
reference for unaffected components. The former supplemental inventory
(`verification/inventory-beui-sync.json`, removed 2026-10-07; Git history has it) recorded the newer source files and consumer routes. The existing MIT notice matches this revision.

The update includes Tabs overflow controls, Inline Slider, stepped Range Slider geometry,
Tooltip positioning/controlled anchors, Morph Popover opacity lifecycle, single-question
Approval Card navigation and title-only Toast alignment. The four generic charts this update
brought in (Heat Calendar, Bump Chart, Funnel Chart and Composition Chart) were removed in
0.20: Glaze carries no chart library, and applications use their own. Financial charts and the
Prediction Market Card remain outside scope.

# Integration boundaries

- Solid owns reactive props, refs and disposal. Existing Ark controls continue to own
  applicable keyboard, focus and ARIA behavior.
- Static presentation uses StyleX and Glaze semantic colors. The upstream website's
  new blue default, sponsorship, analytics and OpenNext deployment are not adopted.
- Tabs uses a local non-overshooting spring for the scrollable compound control. Other
  components keep their independently qualified motion presets.
- Floating UI supplies Tooltip collision positioning, including virtual points; Glaze
  retains its own DOM motion and Ark semantics.

# Public imports

Inline Slider was retired in the Storybook
review; use the Fluid Functionalism `slider`.

Stepped Range Slider now uses the source's slim 4 × 24px thumb
without elevation; the focus treatment remains independently tested.

# Reviewed source differences

The current source defaults to blue primary controls; Glaze retains its established
semantic palette, including monochrome Tabs. Keyboard navigation remains owned by
Ark; source preview buttons do not implement the same roving-tab keyboard behavior.
This is an engineering review, not a claim of pixel parity
or human visual acceptance. Inline Slider retains the Glaze keyboard focus ring.

# Aspect ratio

[beUI de52f33](https://github.com/starc007/ui-components/tree/de52f337e520e7ee37749b36eb1c32df86137bcb),
observed October 6, 2026 (`components/motion/aspect-ratio.tsx` and its preview; the MIT notice is unchanged).

Upstream is a `motion.div` frame with an absolute content layer, plus an image that
projects its own layout so the frame's reshape scales it uniformly, with `animated`
and reduced-motion opt-outs. Glaze ships it as style functions, not components
(`src/stylex/aspect-ratio.ts`, re-exported by `src/components/aspect-ratio.tsx`):

- The frame and content layer are CSS, so they are `aspectRatio()` and
  `aspectRatioFill()` on the application's own elements, following `button()`.
  Arbitrary ratios are one dynamic StyleX style carrying a lowercase custom property
  (`--aspect-ratio`): `stylex.attrs` kebab-cases generated names such as
  `--x-aspectRatio`, which would no longer match the rule's `var()`.
- `fit` (cover/contain/fill/none) is an addition: upstream always crops with cover.
- The animated morph is a small helper, `attachAspectRatioMotion` (`src/motion/aspect-ratio.ts`),
  exposed as `aspectRatioMotion()`. It reads
  the target ratio from the `data-aspect-ratio` attribute and springs the frame's own
  `aspect-ratio` on `layoutSpring` (upstream's `SPRING_LAYOUT`) instead of projecting
  layout: a `cover` layer then scales uniformly for free, with no JS-owned image sizing
  and no intrinsic width/height props. Reduced motion snaps; a mid-glide change continues
  from the shown ratio. Frames without the ref simply snap.
- Dropped: the image component and its required `width`/`height` (a `cover` layer needs no
  intrinsic size), and the context that coupled image and frame.

Evidence: `tests/aspect-ratio.spec.ts` (Storybook `Components/Aspect Ratio`).

# Reproduce

```sh
bunx vp run skill:check
```

The reference-fixture scripts that once snapshotted the beUI revisions were removed
(2026-10-07; Git history has them). Behavioral checks and an agent's visual inspection do
not establish human visual acceptance.

# Image viewer (October 2026)

[beUI de52f33](https://github.com/starc007/ui-components/tree/de52f337e520e7ee37749b36eb1c32df86137bcb)
added `morphing-lightbox` (docs slug `image-viewer`). Glaze ports it as the
`patterns/effects/image-viewer` pattern.

- **Placement.** Expressive, not a primitive: its point is the interaction (a shared-element
  flight, zoom, pan, swipe). It composes UI SDK's Dialog, which stays the primitive, and no primitive
  imports it ([architecture](architecture.md#module-layout-celadosglaze46)).
- **API.** Prop-driven (`images`, `value`/`onValueChange` as the open index) rather than beUI's
  compound parts: the thumbnail is the FLIP origin of the stage picture, so the gallery and the
  lightbox must be one owner; applications that need their own layout compose `Dialog`.
- **Dialog.** UI SDK's Dialog owns role, `aria-modal`, the focus trap, Escape, scroll lock and focus
  return (`finalFocus` is the thumbnail of the picture then shown, so paging and closing land on
  the right one); an animation on `data-ending-style` holds it open while the picture flies back. beUI's own focus scope and presence gate are not ported.
- **Motion.** One framework-free attachment (`patterns/effects/image-viewer/motion.ts`) drives the binding:
  FLIP with a clip that emulates the thumbnail's cover crop, slide between pictures, zoom about the
  pointer, pan limits from the picture's edges, pinch, double-tap, swipe with the gallery edge
  resisting. Springs are FF's tiers (`@celados/glaze/springs`: slow for the flight, moderate for
  pose changes); beUI's `SPRING_LAYOUT`/`EASE_DRAWER` are not used. Reduced motion drops the
  flight, the slide and the zoom easing, keeping short fades.
- **Not ported.** beUI's `useImageViewer` hook and `renderCaption`; the failed-image notice (the
  picture's `alt` remains).
