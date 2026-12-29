# Toolbar on UI SDK

Batch `next-batch/leftovers` (twin: Toggle for the item look, Progress for files and typing), UI
SDK 0.1.0-beta.2 through the repack. New in Glaze: no Ark/Zag predecessor.

| Field        | Value                                                                              |
| ------------ | ---------------------------------------------------------------------------------- |
| UI SDK entry | `@ui-sdk/solid/toolbar`                                                            |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/toolbar.md`                            |
| Files        | `src/{primitives,stylex,components}/toolbar.ts(x)`, `src/styles/toolbar.stylex.ts` |

## Shape

```tsx
<Toolbar aria-label="Formatting">
	<ToolbarButton icon={IconUndo2} tooltip="Undo" shortcut="mod+z" />
	<ToolbarSeparator />
	<Toggle label="Bold" />
	<Menu>
		<ToolbarButton
			label="Share"
			render={(props) => <MenuTrigger {...props} />}
		/>
		<MenuContent>…</MenuContent>
	</Menu>
	<ToolbarGroup aria-label="History">…</ToolbarGroup>
	<ToolbarInput aria-label="Find" />
	<ToolbarLink href="/docs" label="Docs" />
</Toolbar>
```

- `ToolbarButton` and `ToolbarLink` are designed items: `label` and `icon` data props, FF's ghost
  button (`stylex/button`), square without a label; `children` withheld. `render` is UI SDK's,
  verbatim: a menu, select or tooltip trigger joins through it and receives the item's content.
- `ToolbarInput` wears `stylex/input` at the buttons' height; `ToolbarSeparator` is a 1px line
  across the toolbar, 20px long (16 compact), 4px from its neighbours. `variant` is `outline`
  (the default: a 1px frame 4px out, corners nested around the buttons) or `ghost` (no frame);
  `surface` raises the bar instead (card, shadow 2, padding).
- FF's Toolbar design (craft.md#toolbar at 80c6f1f): one fluid hover fill for every item
  (`attachFluidHover` on the root, the `highlight` part); a button's or toggle's own hover fill
  steps aside inside a toolbar (`toolbarMarker`), a pressed toggle is never lit and reads in the
  foreground. `tooltip` on a glyph button names it (UI SDK's `type="label"`) and shows its
  `shortcut` as caps; on a labelled button it describes, and the `shortcut` caps sit at the
  button's end. Tooltips open on `tooltipSide` (top, or right on a vertical toolbar), 8px out.
  Roving focus, toggle semantics and tooltip grouping stay UI SDK's.
- Disabled items stay reachable with `aria-disabled`; with the `stylex/button` fix in this batch
  they keep pointer events, so a tooltip on one opens (story Disabled).

## Scenarios

| Scenario (UI SDK page, APG)                                 | Test                     |
| ----------------------------------------------------------- | ------------------------ |
| Named, horizontal; `checkPattern('toolbar')`                | contract (5 stories)     |
| Arrows move through every item and wrap; Home, End; RTL     | contract (ltr, rtl)      |
| Arrows never press a toggle; Space does                     | contract                 |
| One tab stop; Tab returns to the item focused last          | contract                 |
| Controller focuses the toolbar                              | contract                 |
| Disabled reachable; `focusableWhenDisabled={false}` skipped | contract; spec (tooltip) |
| Menu trigger: Down opens, Escape returns, arrows move past  | contract; spec           |
| A field keeps Home and End                                  | contract                 |
| Vertical; loop off; disabled toolbar; named group           | contract                 |
| Separators run across; links follow `href`                  | spec                     |
| Native attributes; composed from the layers; leaks          | spec                     |
| Outline frame and nested corners; ghost                     | spec                     |
| One hover fill; a pressed toggle never lit                  | spec                     |
| Separator 20/16px, 4px apart                                | spec                     |
| Tooltip names a glyph button, shows caps; side per axis     | spec                     |
| Shortcut caps at a labelled button's end                    | spec                     |

## Gaps

- No pending-values pair (exempt): the toolbar has no controlled input; its toggles' are Toggle's.
