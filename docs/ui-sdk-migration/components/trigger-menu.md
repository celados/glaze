# Trigger Menu on UI SDK

Batch `next-batch/leftovers` (popup, twin Menu), UI SDK 0.1.0-beta.2 through the repack. No
Ark/Zag predecessor: a new component on UI SDK's Trigger Menu (suggestions at the caret when a
trigger such as `@`, `/` or `#` is typed).

| Field        | Value                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------- |
| UI SDK entry | `@ui-sdk/solid/trigger-menu`                                                                 |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/trigger-menu.md`                                 |
| Files        | `src/{primitives,stylex,components}/trigger-menu.ts(x)`, `src/styles/trigger-menu.stylex.ts` |

## Shape

```tsx
<TriggerMenu triggers={[{ char: '@', items: people }]} onSelect={mention}>
	<Field>
		<FieldLabel>Message</FieldLabel>
		<FieldControl render={(props) => <TriggerMenuInput {...props} />} />
	</Field>
	<TriggerMenuHint />
	<TriggerMenuStatus />
	<TriggerMenuContent>
		<TriggerMenuEmpty>No one found</TriggerMenuEmpty>
		<TriggerMenuList />
	</TriggerMenuContent>
</TriggerMenu>
```

- Every part is UI SDK's props verbatim. The field is the app's: `TriggerMenuInput` has no look
  of its own and takes a Glaze `FieldControl`'s box through `render` (the page's composition), or
  `input({ multiline: true })`; inside a TokenInput it is left out.
- `TriggerMenuContent` is Menu's surface with the anchored popup motion (it never presents as a
  sheet: no `data-presentation`), at most 300px tall and `--available-height`, its children inside
  a ScrollArea (a value or a function of the content state, as UI SDK's). Omitted, a Glaze
  `TriggerMenuList` renders the current trigger's items.
- `TriggerMenuList` without children renders the visible data items (strings, items, groups,
  separators) as Glaze rows, as UI SDK's renders them unstyled; a command's `arguments` and
  `after` keep working (UI SDK reads them from the trigger's data: spec Commands).
- `TriggerMenuItem` is a designed row (Menu's): `label` (UI SDK's, the text shown, matched and
  inserted), `icon` in UI SDK's `TriggerMenuItemIcon` (`mirror`), `description` (a second line,
  `aria-describedby`); `children` withheld.
- `TriggerMenuStatus` is visually hidden (the page: render one, the field never says the count);
  `TriggerMenuHint` is muted ghost text UI SDK places at the caret; `TriggerMenuEmpty` one muted
  line while `data-empty` or `data-loading`; the list fades while `aria-busy`.

## Scenarios

No inherited scenarios (new component). The page's tested behavior and states:

| Scenario                                                        | Covered by                            |
| --------------------------------------------------------------- | ------------------------------------- |
| A typed trigger opens every item; typing filters; Enter inserts | contract; spec Mentions; hydration    |
| A textarea stays a textbox and controls the list                | contract                              |
| An input is a combobox with `aria-expanded`                     | contract; spec SingleLine             |
| `aria-activedescendant` waits for an arrow key; focus stays     | contract; spec rows                   |
| Escape dismisses and keeps the text; the shortcut reopens       | contract; spec Mentions, Controlled   |
| The empty part keeps the list open with no match                | spec Mentions                         |
| A disabled item is highlighted, not chosen                      | contract; spec Rows                   |
| Several triggers; `boundary: "start"`; a loader                 | spec Triggers, Loading                |
| Commands: hint, Tab per argument, Enter finishes, submit after  | spec Commands (both)                  |
| Composed rows: glyph, description, groups, keywords             | spec Rows                             |
| A long list is bounded and scrolls                              | spec Long                             |
| Enter and exit motion play (fail without the transitions)       | spec motion                           |
| Controller: `open()` types the trigger, `insert()`              | spec Controller                       |
| Native attributes, class, style, handlers on the popup          | spec NativeProps                      |
| The status is polite and visually hidden                        | spec "the status is polite…"          |
| Composed from the layers                                        | spec "composed from the layers"       |
| Unmount leaves nothing                                          | spec (production build)               |
| `checkPattern('combobox')`                                      | contract: the single-line input, open |

## Gaps

- `checkPattern('combobox')` runs on the open list only: closed, the input opens on a typed
  trigger, not on Down Arrow (the page's Keyboard table), and the checker asks for Down Arrow.
  A textarea has no APG pattern to check.
- No keyboard ring on the highlighted row: UI SDK writes no `data-modality` for a trigger menu
  (focus stays in the field) and the page's Styling section lists none; the soft fill is the
  highlight.
- `controller.insert()` writes only while the field has focus; the Controller story calls
  `focus()` first. Not filed (the page says "inserts at the caret", which a blurred field has
  none of).
- No pending-values pair: `open` shows only with a match (exempt in the map).
- Token Input's stories still dress the primitive Trigger Menu in the Select look
  (`stories/fluid/token-input-cases.tsx`); they could use this component.
