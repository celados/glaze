---
type: Reference
title: Fluid port: table, sidebar, nav menu, carousel dots, file thumbnail
status: active
description: >
  Phase 2 B2 ports, recorded differences and design notes.
when: >
  Re-porting, reviewing or syncing this component, or adding a recorded difference or Glaze addition for it.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T12:00:00+08:00 }
---

## Glaze additions and recorded differences (Phase 2, B2)

Table, sidebar (with nav menu, nav item, sidebar core and sidebar menu), carousel dots and
file thumbnail. 552 frames against the Solid Explorer (light and dark, rounded/pill,
default/compact, every variant and the motion timelines); 534 pixel-identical, 18 with a written
cause below; no frame is unstable on either side in the final run.

- **Tokens.** `size.cellPy` (8/5), `size.navRow` (32/28), `size.navSub` (28/24): FF's `py-2`,
  `h-8` and `h-7` per density. Each row publishes its button's height as `--row-h` (read through
  `:has()` on the button's `data-size`, so `sm` and `lg` rows count), and the badge and actions
  center on it, as FF 070868b.
- **Table.** FF's plain table replaces the old base table. The old, feature-rich table (sorting,
  selection, virtualisation, `table-menu`) moves to `data-table` (Solid and React): the name `table` now
  means the plain, fluid-hover table. Public path change: `table` and `react/table` become
  `*/data-table`; `table` is now one file. `src/motion/table.ts` and `src/utils/table.ts` became
  `data-table.ts`. The selection column keeps `checkbox`.
- **Sidebar.** The motion is `attachFluidSidebarMenu` (a DOM-driven menu scope: one hover layer across
  menu rows and sub-menus, roving tabindex, the keyboard ring, `rerender()` through `hover.update()`),
  `createCollapse` (the sub-menu and group height collapse), `attachScrollFade` (the content's top and
  bottom fade and divider, JS-driven so the first frame is right) and the existing shell/panel/ring
  attachments; the width and `x` of the shell are motion styles. The drawer is the Ark Dialog (scroll
  lock, focus trap and restore, Esc and outside press) with FF's slide and scrim. The desktop shell stays
  mounted across the breakpoint and fades; `SidebarContent` uses the scroll area (`contentStyles` is a
  new prop) on desktop and a native scroller inside the sheet. `SidebarRail` prevents default on pointerdown
  (a native link drag beside the rail would cancel the resize). The `icon` collapse mode is not ported (FF
  does not either). `useSidebar()` exposes `registerSide` so the default shortcut mirrors the edge (`[` / `]`).
- **Nav menu.** A fresh hover session never starts from the active route (FF `use-fluid-hover` sync: no `from`); it fades in on the hovered link.
- **Nav menu.** `attachFluidNavMenu` (hover layer, selection layer, ring, arrows) with `setActiveSlug`;
  `NavItem` passes `rel` and `onClick` through to the link, so an application can route it. FF's
  `next/link` is a stub in the reference app (`verification/fluid/reference/next-link-stub.tsx`).
- **Carousel dots.** `attachFluidDots`: the width springs, the fill and the autoplay clock (a rAF clock as
  FF's `requestAnimationFrame` loop). `CarouselDots` is the one component; the dots are `Repeat`ed.
- **File thumbnail.** `pdfjs-dist` is an optional peer (and a dev dependency): the PDF first page renders
  through `loadPdfjs` and `renderPdfFirstPage`; the reference app aliases it to a stub so both sides draw
  the same placeholder.

Causes of the 18 recorded frames:

- **Carousel dots, autoplay `fill-96` and `advance-16` (4 frames, 12 px each).** The autoplay fill is a rAF
  clock; FF commits React state on a macrotask after the frame, Solid in a microtask, so the fill phase
  differs by one 16ms step on two frames. Every later frame is equal.
- **Sidebar peek, hover opening (`open-16` to `open-160`, 8 frames).** The
  hover-opened card moves over a few frames; FF starts it from a React commit (a macrotask), Solid from a
  microtask, so the transient frames sit at a different phase of the same spring. Every frame from
  `open-320` is equal, as is the whole click-opened peek. `light-open-16` was once unstable on the reference
  side (two reference captures differed); the final run captured it repeatably, 56 pixels.
- **Sidebar sheet, close (`close-16` to `close-96`, 6 frames).** The exit of the Ark Dialog differs from
  Radix's at its edge column while the panel leaves; open and the end state are equal and focus returns to
  the trigger on Escape in both.

Other differences that do not show in a frame, kept for the record: an outside press closes the peek one
frame later (React batching); Ark and Radix size the scroll thumb differently while content resizes
(scenes wait out the linger); the overflow threshold of the scroll area settles in a different task.

## Design notes (not decided here)

- **`InputField` against `Input` / `Field`.** `Input` (beUI) has success and trailing-icon states and
  animated messages that `InputField` lacks; `Field` is the Ark compound. Replacing either would break
  `signup-form` and the React binding, so both stay and `InputField` ships beside them.
- **`Badge` against `animated-badge`.** Static label (FF) against animated status transitions (beUI):
  different jobs, both stay.
- **`InputCopy` against `clipboard`.** The Ark clipboard wrapper stays for composed controls; `InputCopy` is the
  single-button row.
- **No base `Card` existed**; `card-folder`, `tilt-card`, `wallet-card` and `hover-card` are beUI
  extensions and are untouched.

# Sync 2026-11-09 (3699f84 to 2bfb830)

- **TableEmpty** (new): `columns`, `title`, `description`, `action`, `rows` (default 3). It holds `rows` body rows of
  height (one line box plus the cells' `size.cellPy`) so filling the table does not shift what is under it. FF's
  `children` slot is not ported (styled layer: data props only).
- **Sidebar.** Below the drawer breakpoint the rail gives its width back on the same exit tween as the CSS dissolve
  (the inset slides into the space). The breakpoint fade (`@starting-style` and the durations) joins only after
  hydration, so the server-rendered rail does not fade in on first paint.
