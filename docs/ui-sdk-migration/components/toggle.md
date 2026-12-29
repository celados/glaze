# Toggle and ToggleGroup on UI SDK

Batch `next-batch/controls` (simple controls, twin Switch), UI SDK 0.1.0-beta.2 through the repack.

| Field        | Value                                                                            |
| ------------ | -------------------------------------------------------------------------------- |
| UI SDK entry | `@ui-sdk/solid/toggle` (`Toggle`, `ToggleIcon`, `ToggleGroup`, controllers)      |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/toggle.md`                           |
| Files        | `src/{primitives,stylex,components}/toggle.ts(x)`, `src/styles/toggle.stylex.ts` |

ToggleGroup is not a module of its own: UI SDK documents it on the Toggle page, from the same
entry, so it is one module (`toggle`) with two exports.

## Shape

```tsx
<Toggle label="Pin" icon={IconPin} pressed={p()} onPressedChange={setP} />
<Toggle aria-label="Favorite" icon={IconStar} />
<ToggleGroup multiple aria-label="Formatting" value={v()} onValueChange={(next) => setV(next)}>
	<Toggle value="bold" label="Bold" />
	<Toggle value="italic" label="Italic" />
</ToggleGroup>
```

- The look is the ghost button recipe (`stylex/button`) with its paint variables re-pointed by
  `data-pressed`: FF's neutral selected tint (`colors.active`) under accent text (`brand.text`).
- `Toggle` withholds `children` (data props `label`, `icon`, `mirror`); `ToggleGroup` keeps
  UI SDK's props verbatim and themes its toggles (`size`, `color`).

## Scenarios

| Inherited scenario                                                 | Now                                                                 |
| ------------------------------------------------------------------ | ------------------------------------------------------------------- |
| Fluid/Toggle Default, IconOnly                                     | story Default; spec "a glyph-only toggle is a square…"              |
| Fluid/Toggle Toned; "a pressed Toggle holds its color"             | story Toned; spec "pressed holds the selected tint…", "each accent" |
| Toggle: aria-pressed, click and keys, glyph-only names             | contract (APG button scenarios)                                     |
| Fluid/ToggleGroup Single, Multiple                                 | stories GroupSingle, GroupMultiple; spec and contract               |
| ToggleGroup: single and multiple values, roving focus              | contract "a group is one tab stop…", "one at a time…"               |
| ToggleGroup RootProvider: an outside setValue presses              | story GroupMultiple (controller clears); spec                       |
| attachments / availability / thinking-steps / DropdownSearch specs | dropped: patterns and other components' scenarios                   |

## Gaps

- No `checkPattern`: the group is `role="group"` (UI SDK's documented choice, so it can sit in a
  Toolbar) and the checker has no toggle-button pattern; the keyboard is the contract's.
