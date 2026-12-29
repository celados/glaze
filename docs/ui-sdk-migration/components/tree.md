# Tree on UI SDK

> List batch (2026-11-15, `next-batch/lists`): the look is `treeStyle()` / `treeStyleList()`;
> the component imports public layers only, and `stories/fluid/tree-composed.tsx` builds it from
> the public layers ("Composed from the layers").

A hierarchy of rows with expandable branches. UI SDK owns the `tree` role, levels, expansion, selection, typeahead, lazy branches and the controller; Glaze adds the rows (indent by `--tree-level`), the turning chevron, glyphs and the group sliding open.

| Field            | Value                                                                                                                                                              |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| UI SDK entry     | `@ui-sdk/solid/tree` (0.1.0-beta.2-celados.2)                                                                                                                      |
| UI SDK docs page | `node_modules/@ui-sdk/solid/docs/components/tree.md`                                                                                                               |
| Twin             | Select (rows); the group motion from Collapsible                                                                                                                   |
| Styled file      | `src/components/tree.tsx`                                                                                                                                          |
| Style file       | `src/styles/tree.stylex.ts`, `src/stylex/tree.ts` (`@celados/glaze/stylex/tree`)                                                                                   |
| Seam             | `src/primitives/tree.ts`                                                                                                                                           |
| Tests            | `tests/storybook/tree.spec.ts`, `tests/conformance/tree.contract.ts`, `tests/ssr/hydration/components/tree.spec.ts`, `tests/storybook/pending-values/tree.spec.ts` |
| Server rendering | exempt from `test:ssr` (the hydration fixture covers server HTML)                                                                                                  |

## Shape

```tsx
<Tree aria-label="Files" items={files} defaultExpanded={['app']} onValueChange={setValue} />
<Tree aria-label="Project">
	<TreeItem value="src" label="src" icon={IconFolder}>
		<TreeItem value="src/index.ts" label="index.ts" icon={IconFile} />
	</TreeItem>
</Tree>
<Tree aria-label="Stack" items={stack} mode="none" checkable onCheckedChange={setChecked} />
<Tree aria-label="Docs" items={pages} mode="none" current={current()} />  // items with href
```

- Native `class`, `style`, `id`, `data-*`, `aria-*`, handlers and `render` land on the
  `treeitem`; the row's look (and `styles`) is on the label.
- `children` may be UI SDK's function form: it gets the item's `TreeItemState` and its result goes
  in the item's `TreeGroup`.
- A data item's `href` renders its label as a link (UI SDK's "Links"): a press and Enter follow it.
- With `checkable`, each row shows UI SDK's `TreeItemCheckbox` as the checkbox square
  (`stylex/checkbox`'s look) with the tick or the dash; it renders only in a checkable tree.

## Scenarios

Inherited from [inheritance](../inheritance.md); old story names are
not carried over, every state has a story in `stories/fluid/tree.stories.tsx`.

| Scenario                                                   | On UI SDK                                                                        | Test                                 |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------ |
| Levels, expansion and selection                            | UI SDK                                                                           | spec: semantics…                     |
| A folder click toggles without selecting; a file selects   | UI SDK: a press on a branch selects it and toggles it (`expandOnPress`)          | spec: a press on a folder…           |
| One tab stop, arrows move, collapse, expand, enter folders | UI SDK                                                                           | spec: keyboard…, contract (ltr, rtl) |
| Disabled rows stay focusable but never activate            | UI SDK                                                                           | spec: disabled…, a disabled item…    |
| Unmount releases hover layers and observers                | —                                                                                | spec: leak (production build)        |
| Multiple: files select together, folders never             | UI SDK `mode="multiple"`: a press toggles, Shift extends; folders are selectable | spec: multiple…                      |
| Checkboxes: checked, mixed, unchecked; press and Space     | UI SDK `checkable`, `TreeItemCheckbox`                                           | spec: checkable…                     |
| Link rows                                                  | UI SDK `TreeItemData.href`, label rendered as `<a>`                              | spec: data items with href…          |
| Children as a function of the item's state                 | UI SDK's function children on `TreeItem`                                         | spec: children as a function…        |
| Native attributes on the item                              | the `treeitem` host                                                              | spec: native class, style…           |

## Gaps

- **A composed branch's label and indicator lack `data-branch` / `data-expanded`** (the item has
  them): Glaze styles the chevron from the item (`[data-branch] > * > *`), which works for data and
  composed items. Minor, [#573](https://github.com/vercel-labs/ui/issues/573).
- `TreeItemCheckbox` renders, unchecked (`data-unchecked`), in a tree without `checkable`: Glaze
  renders it only when its `Tree` has `checkable` (a context). Minor, backlog line.
