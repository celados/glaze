---
type: Reference
title: Fluid port: command menu
status: active
description: >
  Command menu port notes (Phase 2, B3).
when: >
  Re-porting, reviewing or syncing this component, or adding a recorded difference or Glaze addition for it.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T12:00:00+08:00 }
---

# Command menu

- **Items are data, the field keeps focus.** `CommandMenu` takes `items`; the field is the keyboard owner
  (`role="combobox"`, `aria-activedescendant`), the list a `role="listbox"` of `role="option"` rows. The
  pure parts (shortcut syntax, filter, sectioning) are `src/utils/command-menu.ts`, unit-tested by
  `scripts/command-menu.test.mjs`.
- **One highlight, kept where it was.** The list is a fluid hover list (`createFluidHover` + `syncRows`).
  `leaveActive` (new option) keeps the lit row when the pointer leaves the list instead of passing through
  "none", as FF's `onMouseLeave` + restore does in one batch. `syncRows` now re-registers a row whose
  `data-fluid-hover-index` changed: a filter renumbers the rows in place, and the old registration kept the
  highlight on an index that no longer existed.
- **The panel follows its rows** (`src/motion/fluid/command-menu.ts`): the frame springs to the column's
  measured height on `moderate` with explicit `[current, target]` keyframes, a `ResizeObserver` report of
  the height already being sprung to does not restart it (as the chips field). Keyboard moves scroll the row
  to the middle of the viewport on `fast`.
- **`scroll-fade` is 48px.** FF's list writes `[--scroll-fade-size:32px]`, which loses to the unlayered
  `.scroll-fade { --scroll-fade-size: 48px }` in `globals.css`: what FF paints, and what the pixels compare,
  is 48px. `src/styles/scroll-fade.stylex.ts` states the mask and the scroll-driven hairline once (the divider
  and the fade share the scroller's timeline by name). `ScrollArea` gained `contentStyles` (the content
  sizer is a `display: block` here so rows truncate).
  Without scroll-driven timelines (Firefox) there is neither fade nor hairline (FF b259396), and a list with
  no footer drops its end hairline (FF 466e3a6, now `divider` itself, FF cdf2171): as the panel's last child
  it would double the panel's own edge.
- **Filters.** `CommandMenuFilters` applies the compact theme to its bar. FF also forces `width: auto` on
  every `[role=combobox]` inside it, a descendant rule StyleX cannot express: pass `styles` to the
  controls you compose. Portaled popups they open take their own `size`.
- **Dialog shell.** Ark focuses the field a frame after the panel mounts, Radix when it mounts: the field's
  glyph (`group-focus-within`, 80ms) starts one frame later in `fluid-command-menu-dialog-motion` `open-32` and
  `open-48` (73 and 86 pixels, the glyph only). Focus returns to the trigger that opened the dialog, and
  not for a dialog opened by the shortcut alone (nothing was focused).
- **Reference fixture.** `main.tsx` no longer wraps the app in `BaseProvider`: upstream's `useBase()` then
  reads "radix", the flavor every port follows; the command menu pulls its Dialog, Tabs and Select through the
  flavored wrappers, which would otherwise render the Base UI twins. The fixture also mirrors its size step
  onto `html[data-size]` (FF's `text-caption` reads it, set by the docs site from its root provider).
- **`command-palette` stays.** It is the beUI motion block (blurred scrim, shared search cursor), not a
  basic twin of this component; it is not retired.

# Sync 2026-11-09 (3699f84 to 2bfb830)

- No results keeps the height the last results showed (what was on screen of it, not what scrolled) and centers the
  message in it (`src/motion/fluid/held-height.ts`; also Combobox and the searchable menu).
- **`CommandMenuPlatform`** (`mac`): tells the server render which shortcut glyphs to draw (`useIsMac` and the menu's
  shortcut caps), so caps paint as the command key or Ctrl from the first frame; without it the server draws the
  command key and a wrong guess swaps after hydration. Derive `mac` from `Sec-CH-UA-Platform` or the User-Agent.

- `destructive` (FF sync): a `CommandItem` prop (`data-destructive`); label and glyph in the danger
  color at 80% until highlighted. UI SDK's data type has no such field, so a data row reads it only
  from an object typed `CommandDataItem & { destructive?: boolean }`.
