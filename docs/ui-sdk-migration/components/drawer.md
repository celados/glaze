# Drawer on UI SDK

> Task 4, popup batch (2026-11-15): the look is `src/stylex/drawer.ts`
> (`@celados/glaze/stylex/drawer`, `drawerStyle()` → `backdrop`, `content`, `handle`, `title`,
> `description`, and `drawerStyleList`).

| Field            | Value                                                  |
| ---------------- | ------------------------------------------------------ |
| UI SDK entry     | `@ui-sdk/solid/drawer` (0.1.0-beta.2)                  |
| UI SDK docs page | `node_modules/@ui-sdk/solid/docs/components/drawer.md` |
| Twin             | Dialog                                                 |
| Styled file      | `src/components/drawer.tsx`                            |
| Style file       | `src/styles/drawer.stylex.ts`                          |
| Seam             | `src/primitives/drawer.ts`                             |
| Exempt           | `ssr`                                                  |

## Shape

```tsx
<Drawer side="bottom" snapPoints={[0.5, 1]}>
	<DrawerTrigger render={(trigger) => <button {...trigger}>Filters</button>} />
	<DrawerBackdrop />
	<DrawerContent>
		<DrawerHandle aria-label="Resize" />
		<DrawerTitle>Filters</DrawerTitle>
		<DrawerDescription>Narrow down the results.</DrawerDescription>…
	</DrawerContent>
</Drawer>
```

UI SDK places, drags, snaps and animates the sheet (`translate`, the backdrop's opacity, every
`--drawer-*` variable); Glaze sets its size, surface, inner-edge corners (`shape.sheet` by
`data-side`), the backdrop's color and the handle's 36×4 grip in a 48×24 press target.

## Scenarios

| Inheritance                                                   | Here                                                           |
| ------------------------------------------------------------- | -------------------------------------------------------------- |
| Default, Sheet; name, Escape, scrim, focus return             | spec: a bottom sheet…; contract                                |
| NoEscape; closeOnEscape off                                   | story NoDismiss; spec + contract                               |
| SnapPoints, SheetSnapPoints; half then full, controlled point | spec: SnapPoints                                               |
| RootProvider                                                  | story Controller; spec                                         |
| MenuInDrawer, PopoverInDrawer, SelectInDrawer                 | story NestedOverlays; spec                                     |
| Sheet: scrolling the list does not drag it                    | story Scrollable; spec (scrolls inside)                        |
| Placement right / left (from Dialog)                          | story Sides; spec                                              |
| Swipe: short snaps back, past the threshold closes            | spec: mobile touch (header & handle dismiss under scroll-snap) |
| Reduced motion: no settle transition                          | UI SDK's (it owns `translate`)                                 |
| Presence; onEnterComplete / onExitComplete                    | dropped: mechanism (`onOpenChangeComplete` verbatim)           |
