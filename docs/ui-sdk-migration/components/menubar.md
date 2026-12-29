# Menubar on UI SDK

Batch `next-batch/leftovers` (popup, twin Menu), UI SDK 0.1.0-beta.2 through the repack. No
Ark/Zag predecessor: a new component on UI SDK's Menubar.

| Field        | Value                                                                              |
| ------------ | ---------------------------------------------------------------------------------- |
| UI SDK entry | `@ui-sdk/solid/menubar`                                                            |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/menubar.md`                            |
| Files        | `src/{primitives,stylex,components}/menubar.ts(x)`, `src/styles/menubar.stylex.ts` |

## Shape

```tsx
<Menubar aria-label="Application">
	<Menu onAction={run}>
		<MenuTrigger>File</MenuTrigger>
		<MenuContent>
			<MenuItem value="new" label="New" shortcut="mod+n" />
		</MenuContent>
	</Menu>
	…
</Menubar>
```

- `Menubar` is UI SDK's props verbatim plus `size` and `styles`; the bar is a quiet row (a column
  with `orientation="vertical"`). The menus inside are Glaze's `Menu` parts unchanged: UI SDK says
  "There are no separate menubar trigger or item components".
- A trigger in the bar wears the bar's ghost look, `menubarStyle({ size }).trigger()` (muted, the
  hover fill, the menu row's soft brand fill while its menu is `data-open`, dimmed with
  `aria-disabled`): `Menubar` provides `MenubarLookContext`, a Glaze `Menu` reads it and its
  `MenuTrigger` composes the look before the app's `class` and `style` (2026-11-15, the closing
  round). A menu inside a menu's popup is not the bar's (the context is null there). Outside a
  bar, Glaze's `MenuTrigger` carries no look of its own; a lone menu's trigger takes `button()`.
  Composed from primitives, the trigger spreads `menubarStyle().trigger()` itself.
- The popups are Menu's: `MenuContent` bounds them by `--available-height` (at most 320px) and
  scrolls them in a ScrollArea.

## Scenarios

No inherited scenarios (new component). The page's tested behavior and states:

| Scenario                                                   | Covered by                               |
| ---------------------------------------------------------- | ---------------------------------------- |
| Named bar, triggers are menu items that open menus         | contract; hydration                      |
| One tab stop; arrows, Home and End between triggers; wrap  | contract (ltr and rtl); spec Basic       |
| Down / Enter / Space open on the first row, Up on the last | contract                                 |
| Escape closes and focuses the trigger; Shift+Tab leaves    | contract                                 |
| Right in an open menu moves to the next menu; submenus     | contract; spec "Right on a row…"         |
| Pointing at another trigger switches an open menu          | spec "the open menu lights its trigger…" |
| Disabled trigger reachable, opens nothing; disabled bar    | contract; spec Disabled                  |
| Vertical: Up and Down, menus open beside                   | contract; spec Vertical                  |
| Menus as data: Glaze rows, shortcuts bound while closed    | spec FromData                            |
| Checkbox and radio rows in a menubar's menus               | spec "the open menu lights…" (View)      |
| Controller `focus()`                                       | spec Controller                          |
| A long menu is bounded and scrolls                         | spec Long                                |
| Exit motion plays (fails without the exit transition)      | spec "motion: a menu leaves…"            |
| Native attributes, class, style, handlers on the bar       | spec NativeProps                         |
| Composed from the layers                                   | spec "composed from the layers"          |
| Unmount leaves nothing                                     | spec (production build)                  |
| `checkPattern('menubar')`                                  | contract: Basic and Vertical             |

## Gaps

- No pending-values pair: Menubar has no controlled input (exempt in the map); each Menu's `open`
  is Menu's pair.
