> Filed upstream: https://github.com/vercel-labs/ui/issues/573 (2026-11-15).
> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Closed upstream before 0.1.0-beta.7 (fixed).

Title: Tree: a composed branch's TreeItemLabel and TreeItemIndicator lack data-branch / data-expanded

### What happens

The Tree docs (Styling, Data Attributes) say `TreeItemLabel` and `TreeItemIndicator` carry their
item's `data-branch` and `data-expanded`, and recommend turning the indicator with its
`data-expanded`. That holds for data items (and for a composed item given `branch`), but not for a
composed branch whose children are a `TreeGroup`: the `TreeItem` gets `data-branch` /
`data-expanded`, while its label and indicator only get `data-level`. The documented indicator CSS
therefore never shows or turns the chevron of such a branch. (`data-selected` does reach the
label.)

### Minimal reproduction

```tsx
import {
	Tree,
	TreeGroup,
	TreeItem,
	TreeItemIndicator,
	TreeItemLabel,
} from '@ui-sdk/solid/tree'

export function Example() {
	return (
		<Tree aria-label="Docs" defaultExpanded={['guides']}>
			<TreeItem value="guides">
				<TreeItemLabel>
					<TreeItemIndicator>›</TreeItemIndicator>
					guides
				</TreeItemLabel>
				<TreeGroup>
					<TreeItem value="guides/start">
						<TreeItemLabel>start.md</TreeItemLabel>
					</TreeItem>
				</TreeGroup>
			</TreeItem>
		</Tree>
	)
}
```

Inspect the "guides" item: `[data-slot="tree-item"]` has `data-branch data-expanded`;
`[data-slot="tree-label"]` and `[data-slot="tree-indicator"]` have only `data-level`. Pressing the
row expands and collapses correctly; only the parts' attributes are missing.

### Versions

- `@ui-sdk/core` / `@ui-sdk/solid` 0.1.0-beta.2, Solid 2.0.0-rc.21
- Chrome for Testing, driven by Playwright

### Expected behavior

The label and indicator of a composed branch carry `data-branch` and `data-expanded`, as the docs
say (styling through the item, `[data-branch] > * > *`, works meanwhile).
