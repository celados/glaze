# Menu on UI SDK

> Task 4, popup batch (2026-11-15): the look is `src/stylex/menu.ts`
> (`@celados/glaze/stylex/menu`, `menuStyle(options)` → one function per part, and
> `menuStyleList`). TriggerMenu and Menubar are their own UI SDK pages and components, not
> Menu's parts: out of this batch.

| Field            | Value                                                |
| ---------------- | ---------------------------------------------------- |
| UI SDK entry     | `@ui-sdk/solid/menu` (0.1.0-beta.2)                  |
| UI SDK docs page | `node_modules/@ui-sdk/solid/docs/components/menu.md` |
| Twin             | Popover                                              |
| Styled file      | `src/components/menu.tsx`                            |
| Style file       | `src/styles/menu.stylex.ts`, `popup.stylex.ts`       |
| Seam             | `src/primitives/menu.ts`                             |
| Exempt           | `ssr`                                                |

## Shape

```tsx
<Menu onAction={run} size="regular">
	<MenuTrigger render={(trigger) => <button {...trigger}>Actions</button>} />
	<MenuContent>
		<MenuItem
			value="rename"
			label="Rename"
			icon={IconPencil}
			shortcut="mod+r"
		/>
		<MenuItem value="delete" label="Delete" destructive />
		<MenuCheckboxItem value="toolbar" label="Toolbar" />
		<MenuRadioGroup value={sort()} onValueChange={setSort}>
			…
		</MenuRadioGroup>
		<MenuSub>
			<MenuSubTrigger label="Share" />
			<MenuSubContent>…</MenuSubContent>
		</MenuSub>
	</MenuContent>
</Menu>
```

Rows take data props (`label`, `icon`, `description`) and withhold `children`; a description is
`aria-describedby`. `MenuContent` without children renders the root's `items`. A link row is
UI SDK's `href` on the item.

## Scenarios

| Inheritance                                               | Here                                                  |
| --------------------------------------------------------- | ----------------------------------------------------- |
| Basic, Fixture, Playground                                | spec: a dropdown…; contract (`menu`)                  |
| Shortcuts: announce their keys                            | spec (`aria-keyshortcuts`, the shortcut text)         |
| Shortcuts: draw caps                                      | spec (one `<kbd>` cap per key in `MenuShortcut`)      |
| Destructive ink and highlight                             | spec: rows…                                           |
| CheckboxAndRadio                                          | spec + contract                                       |
| Descriptions                                              | spec                                                  |
| Links; activate from the keyboard                         | spec: Links                                           |
| Submenus: keyboard and hover intent                       | spec + contract                                       |
| StaysOpen; closeOnSelect off                              | spec                                                  |
| Context menu: pointer, Shift+F10, focus return            | story ContextMenu; spec                               |
| Escape after arrowing returns focus                       | contract                                              |
| RootProvider                                              | story Controller; spec                                |
| Groups                                                    | `MenuGroup` / `MenuGroupLabel` (CheckboxAndRadio)     |
| Search, SearchMulti, Multi, CreateFromTheQuery, Triggered | dropped: a searchable list is Combobox / command-menu |
| Hints, HintsNarrow                                        | dropped: no hint data prop (description covers it)    |
| A render-prop link row runs the app router                | `render` on the row (UI SDK's host prop); not tested  |
| Context menu: touch long press                            | UI SDK's; not tested                                  |
| Row teardown, strict reads, onKeyDown before Zag          | dropped: mechanism                                    |
| Drag handle Move menu                                     | dropped: pattern                                      |

## Gaps

- Disabled rows stay focusable (UI SDK's documented behavior); the old menu skipped them.
- `MenuItem` draws `shortcut` itself: UI SDK's `MenuShortcut` part with one FF keycap per key
  (`useShortcutHint` per key) and `aria-keyshortcuts` from `useShortcutHint`, as UI SDK's item
  does in markup; the item is not given `shortcut`, since it would append its own unstyled span
  (the page documents no way to style that one).
