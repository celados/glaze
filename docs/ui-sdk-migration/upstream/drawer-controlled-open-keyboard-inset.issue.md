> Filed upstream: https://github.com/vercel-labs/ui/issues/625 (2026-11-16).
> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Fixed upstream in 0.1.0-beta.6; the repack patch is dropped in `0.1.0-beta.7-celados.1`.
> Patched in the repack Glaze installs: `@celados/ui-sdk-core` 0.1.0-beta.2-celados.3 (`trackKeyboard`
> measures again when the early size reports a covered strip; `celados/ui-sdk` PATCHES.md).
> Found migrating an app's phone sidebar (a left Drawer opened from app code) to Glaze 1.0.

Title: Drawer: controlled open measures the viewport after render, so a phone gets a keyboard inset with no keyboard

## Summary

A Drawer opened through a controlled `open` prop can get a non-zero `--keyboard-inset` on a phone with no keyboard open. The sheet's host then stops that many pixels short of the bottom edge (`inset: 0 0 var(--keyboard-inset) 0`), and it stays short until the next visual viewport event.

## Cause

`measureViewportEarly` (called from the dialog API's `onOpenChange`) is documented as measuring "as it starts to open, while reading layout is free, instead of after it rendered". With a controlled `open`, `onOpenChange(true)` runs after the render, when the sheet's host is in the DOM but `styleHost` has not made it `position: fixed` yet. For that read the host is in normal flow. A side sheet (for example `side="left"`, 288px wide) inside a flex row pushes the page wider than the device. On a mobile viewport (`<meta name="viewport" content="width=device-width">`) the layout viewport grows to fit, so `innerHeight` is larger than `visualViewport.height`.

`trackKeyboard` then applies `early.get(view)` before measuring itself. `keyboardInset(view, size, 0)` returns `layoutHeight - offsetTop - height` as the covered strip, which is non-zero here. A fresh measurement in `trackKeyboard` (host already fixed) reports 0.

Measured in Chrome's iPhone 13 emulation (390×664) with a left drawer inside a flex app shell:

|                                  | `innerHeight` | `visualViewport.height` | `--keyboard-inset`          |
| -------------------------------- | ------------- | ----------------------- | --------------------------- |
| at `measureViewportEarly`        | 773           | 664                     | —                           |
| at `trackKeyboard`'s first apply | 664           | 664                     | 109px (from the early size) |

## Reproduction

1. Mobile emulation (or a phone). A page with a flex row shell and a `<Drawer side="left" open={open()} onOpenChange={setOpen}>` whose content is ~288px wide.
2. Set `open` to true from app code (not from a `DrawerTrigger`).
3. The drawer's viewport host gets `--keyboard-inset: 109px`. The sheet ends 109px above the bottom edge.

## Suggested fix

Don't trust an early size that reports a covered strip. Measure again when it does, and keep the fast path when it reports none:

```js
const measured = early.get(view)
apply(
	measured && measured.layoutHeight - measured.offsetTop - measured.height <= 1
		? measured
		: measureViewport(view, viewport),
)
```

Or skip `measureViewportEarly` when `onOpenChange(true)` comes from a controlled prop after the render.
