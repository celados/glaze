> Filed upstream: https://github.com/vercel-labs/ui/issues/518 (2026-11-14).
> Status (2026-11-20, `@celados/ui-sdk-*` 0.1.0-beta.13-celados.1): closed upstream by documentation (vercel-labs/ui#751): `keepMounted` no longer claims to let a library drive the exit; Styling and Animation says a scripted exit is waited for only when it starts in the same task that closes the popup. Glaze's motion never owns presence, so nothing changes here.
> Still applies at 0.1.0-beta.2 (re-checked 2026-11-14 on raw `@ui-sdk/solid/popover` with `keepMounted`: an exit started by a `MutationObserver` on `data-open` gets no painted frame; the content is `hidden` and off the top layer by the first frame).

Title: `keepMounted` does not let an animation library drive a popup's exit

### What happens

`keepMounted`'s JSDoc says it exists "for animation libraries that drive the exit from
state". With it set, core still sets `hidden` and calls `hidePopover()` at the moment it would
otherwise have unmounted the content, so a library that starts its exit in reaction to the
close never gets a painted frame.

The cause is ordering. `animateOut` reads `getAnimations({ subtree: true })` synchronously in
the closing task. An effect or a `MutationObserver` starts its animation a microtask later, so
the snapshot is empty and core finishes at once. The CSS-duration timeout applies only when
the snapshot is non-empty.

Measured on `@ui-sdk/solid@0.1.0-beta.1`, Solid `2.0.0-rc.21`, Chromium 156, with WAAPI
animations from the `motion` package:

| How the exit is started                                          | Result                                                                                       |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| CSS transition on `[data-ending-style]` (the documented way)     | Works.                                                                                       |
| Observer or effect on `data-open`, with or without `keepMounted` | Hidden or removed 1.6–2.3 ms after close, 0 exit frames. Popover, Menu and a submenu.        |
| Synchronously in `onOpenChange(false)`                           | Core waits. A controlled `open` set to `false` fires no `onOpenChange`, so that path is cut. |

### What would help

Either of:

1. Correct the `keepMounted` JSDoc and add a short note to "Styling and Animation": exits are
   CSS on `data-ending-style`; an animation started after the close is not awaited.
2. A way to hand core the exit, on popup content parts and on `animateOut`:

   ```ts
   exit?: (element: HTMLElement, signal: AbortSignal) => PromiseLike<unknown> | void
   ```

   Called synchronously inside `animateOut` after `data-ending-style` and `inert` are set; its
   promise joins the `getAnimations()` wait; `signal` aborts on reopen or unmount; the
   existing fallback timer still applies.

Happy to open a PR for either.
