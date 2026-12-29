# ScrollArea on UI SDK

> Task 3 (2026-11-14): the look is `src/stylex/scroll-area.ts` (`@celados/glaze/stylex/scroll-area`,
> `scrollAreaStyle()` → one function per part (root, viewport, content, scrollbar, thumb, corner) and `scrollAreaStyleList`; the Popover composed story takes its visible scrollbar from it); the component imports public layers only, and
> `stories/fluid/scroll-area-composed.tsx` builds it from the public layers.

The last Ark/Zag component. Its rebuild deletes the rest of the old layer: `src/headless/`, the
`@celados/zag` dependency, the `#zag` imports map and the DOM-contract exemption for its styles.

| Field            | Value                                                              |
| ---------------- | ------------------------------------------------------------------ |
| UI SDK entry     | `@ui-sdk/solid/scroll-area` (0.1.0-beta.2)                         |
| UI SDK docs page | `node_modules/@ui-sdk/solid/docs/components/scroll-area.md`        |
| Twin             | Collapsible (files and typing)                                     |
| Styled file      | `src/components/scroll-area.tsx`                                   |
| Style file       | `src/styles/scroll-area.stylex.ts`                                 |
| Seam             | `src/primitives/scroll-area.ts`                                    |
| Used by          | Popover (`PopoverContent`'s body), Select (`SelectContent`'s list) |

## Shape

UI SDK's parts verbatim, each with Glaze's `styles`; call sites compose them:

```tsx
<ScrollArea styles={box}>
	<ScrollAreaViewport role="region" aria-label="Releases">
		<ScrollAreaContent>…</ScrollAreaContent>
	</ScrollAreaViewport>
	<ScrollAreaScrollbar />
	<ScrollAreaScrollbar orientation="horizontal" />
	<ScrollAreaCorner />
</ScrollArea>
```

- `ScrollAreaScrollbar` renders UI SDK's `ScrollAreaThumb` inside itself (a decorative part,
  conventions §5) and withholds `children`. `ScrollAreaScrollToEnd` has no Glaze design: the seam
  keeps it, the styled module does not export it.
- The root's `type` (default `hover`) and its one `scrollHideDelay` (default 600ms) decide when a
  scrollbar shows. No second timing.
- No JavaScript runs while scrolling: the fade, the thumb's hover and press, its thickness and the
  corner are CSS on `data-visible`, `data-orientation`, `data-dragging` and `:hover` (a StyleX
  marker on the track). UI SDK sizes and moves the thumb and keeps scrollbars out of the corner.

## Requirements

| #   | Requirement                                                                     | Class      | On UI SDK                                                                                                                                      | Test                                            |
| --- | ------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| R1  | The platform scrollbar is replaced by a thin thumb                              | experience | UI SDK hides the native one when a scrollbar part renders; Glaze's 4px thumb in a 10px track                                                   | spec: thumb widens…                             |
| R2  | The scrollbar shows on hover and while scrolling, hidden at rest                | experience | `type="hover"` and `data-visible`; opacity and pointer events on it                                                                            | spec: overflows…, a scroll alone…               |
| R3  | Content that fits shows no scrollbar                                            | experience | UI SDK (no `data-visible`)                                                                                                                     | spec: content that fits…                        |
| R4  | It fades in, then out after the pointer leaves or scrolling stops               | experience | in on `moderateDuration`, out on `moderateExit`, after UI SDK's `scrollHideDelay`                                                              | spec: fades in… (animation clock)               |
| R5  | The thumb widens to 6px and darkens 8 → 12% over its track, 16% while dragged   | experience | `:hover` through the marker, `data-dragging`                                                                                                   | spec: thumb widens…                             |
| R6  | The thumb sits 4px in from the track's ends                                     | experience | the track's padding; UI SDK measures the padded track                                                                                          | spec: stays inside its track                    |
| R7  | Dragging the thumb scrolls                                                      | experience | UI SDK                                                                                                                                         | spec: thumb widens… (drag)                      |
| R8  | Keyboard users can scroll a region that has nothing focusable                   | experience | UI SDK makes such a viewport a tab stop; it is named (a region with the app's name; Popover's by its dialog's name)                            | contract: named tab stop, in a popover          |
| R9  | A viewport that does not scroll is no tab stop                                  | experience | UI SDK                                                                                                                                         | contract                                        |
| R10 | Thumb visible in forced colors                                                  | experience | `CanvasText`, `forced-color-adjust: none`                                                                                                      | spec: forced colors                             |
| R11 | Parts follow the page direction                                                 | experience | UI SDK (`inset-inline-end`, RTL thumb offset)                                                                                                  | spec: right to left                             |
| R12 | Popover's body and Select's list scroll inside the popup                        | experience | composed parts                                                                                                                                 | popover.spec "Tall", select.spec "a long list…" |
| R13 | A horizontal area's content is at least as wide as the viewport                 | experience | UI SDK (content `min-width: fit-content` with a horizontal scrollbar)                                                                          | scroll-area-fill.spec                           |
| R14 | One-component API (`orientation`, `viewportStyles`, `viewportRef`, `focusable`) | mechanism  | dropped: parts composed; `ref`, `styles` and `tabindex` on the part                                                                            | map                                             |
| R15 | `ScrollAreaRootProvider` / `useScrollArea`                                      | mechanism  | dropped: `controller={createScrollAreaController()}`                                                                                           | story Controller                                |
| R16 | Native overflow on touch-primary devices                                        | mechanism  | dropped: UI SDK's viewport is always the native scroller                                                                                       | none needed                                     |
| R17 | Two timings (immediate hover hide, 600ms scroll linger) plus a 160ms fade delay | mechanism  | dropped by the owner's ruling: UI SDK's single `scrollHideDelay` (discarded work)                                                              | spec: fades in… asserts the one delay           |
| R18 | Select's list scroller is never a keyboard stop                                 | experience | UI SDK: its Select closes on Tab, so the viewport UI SDK makes a tab stop (the options are not tabbable) is never reached; no opt-out is added | spec: Tab never lands on Select's list scroller |

## Gaps

- **UI SDK docs omit rendered attributes**: the corner's `data-slot="scroll-area-corner"` and
  `data-overflow-x` on the scrollbars, viewport and content (0.1.0-beta.2; listed under
  `observed`). Backlog line, no work.
- **A listbox's scroller is a tab stop.** UI SDK counts tabbable descendants, and a listbox's
  options (`tabindex="-1"`) are not, so Select's scrolling viewport carries `tabindex="0"`. Select
  closes on Tab, so the stop is never reached and Glaze adds no opt-out (a `tabindex={-1}` turned
  no test red). Menu, Combobox and Listbox should check the same when they scroll.
- **Popover's body is named from its dialog** once mounted (`aria-label` / `aria-labelledby`
  read from the `role="dialog"` ancestor), because UI SDK's content state carries no title id.
