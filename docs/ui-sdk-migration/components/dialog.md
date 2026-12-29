# Dialog on UI SDK

> Task 4, popup batch (2026-11-15): the look is `src/stylex/dialog.ts`
> (`@celados/glaze/stylex/dialog`, `dialogStyle(options)` → `backdrop`, `content`, `scroll`,
> `viewport`, `body`, `title`, `description`, and `dialogStyleList`); AlertDialog shares it.

| Field            | Value                                                  |
| ---------------- | ------------------------------------------------------ |
| UI SDK entry     | `@ui-sdk/solid/dialog` (0.1.0-beta.2)                  |
| UI SDK docs page | `node_modules/@ui-sdk/solid/docs/components/dialog.md` |
| Twin             | Popover                                                |
| Styled file      | `src/components/dialog.tsx`                            |
| Style file       | `src/styles/dialog.stylex.ts`                          |
| Seam             | `src/primitives/dialog.ts`                             |
| Exempt           | `ssr` (a closed dialog renders its trigger only)       |

## Shape

```tsx
<Dialog modal dismissible presentation="dialog" controller={dialog}>
	<DialogTrigger render={(trigger) => <button {...trigger}>Share</button>} />
	<DialogBackdrop />
	<DialogContent width="sm" size="regular">
		<DialogTitle>Share this file</DialogTitle>
		<DialogDescription>Anyone with the link can view it.</DialogDescription>
		…
		<DialogClose
			value="done"
			render={(close) => <button {...close}>Done</button>}
		/>
	</DialogContent>
</Dialog>
```

- The content's children sit in a ScrollArea body (24px inset, 16px gap) whose region is named by
  the title; the panel is centered (`position: fixed; inset: 0; margin: auto`) since UI SDK gives
  the top-layer popover no geometry, and caps at the visible viewport less 32px.
- The backdrop covers `100vw × 100dvh`: a modal's scroll lock keeps the scrollbar gutter, which
  `inset: 0` would leave uncovered.
- Enter/exit: the `slow` tier on `data-starting-style` / `data-ending-style`: a fade and a scale
  from 0.97 in place, the backdrop on the same tier so it leaves with the panel (a whiteboard
  report: an 8px drop and a backdrop gone first read as a broken exit); reduced motion keeps the fade. A sheet (`presentation="sheet"`) is UI SDK's to move.
- Surface: level +4 over the opener (`SurfaceProvider`), shadow l4.

## Scenarios

| Inheritance                                                  | Here                                                     |
| ------------------------------------------------------------ | -------------------------------------------------------- |
| Basic, Fixture; name, focus trap, scroll lock, Escape, scrim | spec: a named, described modal dialog…; contract         |
| Sizes, Lg, Xl                                                | story Widths; spec: Widths                               |
| NonModal; modal={false} has no scrim                         | spec: NonModal                                           |
| Uninterruptible; closeOnEscape / closeOnInteractOutside off  | story NoDismiss (`dismissible={false}`); spec: NoDismiss |
| ExternalMachine, DialogRootProvider                          | story Controller (`createDialogController`); spec        |
| Nested                                                       | spec + contract: Escape closes only the inner dialog     |
| Menu, MenuInDialog, PopoverInDialog, SelectInDialog          | story NestedOverlays; spec                               |
| Lifts what opens inside it (surface step)                    | `SurfaceProvider` +4; NestedOverlays renders             |
| Releases trap and lock when unmounted open                   | dropped: mechanism (UI SDK owns trap and lock)           |
| Top, SheetLeft, SheetRight, placement="right"                | dropped: an edge sheet is Drawer (`side`)                |
| Contained, WithASidebar                                      | dropped: a composition (pattern), not the component      |
| image-viewer, folders, shell-diagnostics specs               | dropped: patterns, not in the library                    |

## Gaps

- **Open by default across hydration** is not covered: on the shared hydration page, a Dialog
  rendered open has the open Popover's server nodes replaced (backlog line); the fixture is
  closed only.

- A Dialog presented as a sheet takes UI SDK's sheet motion; its pending state is not styled.
- `DialogContent` names its scrolling body from `[data-slot="dialog-title"]` once mounted: UI SDK's
  content state carries no title id (as Popover).
