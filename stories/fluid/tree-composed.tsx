import { treeStyle } from '@celados/glaze/stylex/tree'
import {
	Tree as GlazeTree,
	TreeItem as GlazeTreeItem,
} from '@celados/glaze/tree'
import {
	Tree,
	TreeGroup,
	TreeItem,
	TreeItemIndicator,
	TreeItemLabel,
} from '@ui-sdk/solid/tree'

import { DemoColumn } from '../previews/demo-column'

// "Composed from the layers": a Tree from `primitives/tree` and `stylex/tree`
// only, beside the pre-bound one (tests/storybook/tree.spec.ts).

function Row(props: { label: string }) {
	const look = treeStyle()
	return (
		<TreeItemLabel {...look.row()}>
			<TreeItemIndicator {...look.indicator()}>
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
					{...look.glyph()}
				>
					<path d="m9 18 6-6-6-6" />
				</svg>
			</TreeItemIndicator>
			<span {...look.text()}>{props.label}</span>
		</TreeItemLabel>
	)
}

function ComposedDocs() {
	const look = treeStyle()
	return (
		<Tree
			aria-label="Composed docs"
			defaultExpanded={['guides']}
			{...look.root()}
		>
			<TreeItem value="guides" {...look.item()}>
				<Row label="guides" />
				<TreeGroup {...look.group()}>
					<TreeItem value="guides/start" {...look.item()}>
						<Row label="start.md" />
					</TreeItem>
				</TreeGroup>
			</TreeItem>
			<TreeItem value="index" {...look.item()}>
				<Row label="index.md" />
			</TreeItem>
		</Tree>
	)
}

export function TreeComposedLayers() {
	return (
		<DemoColumn>
			<ComposedDocs />
			<GlazeTree aria-label="Pre-bound docs" defaultExpanded={['guides']}>
				<GlazeTreeItem value="guides" label="guides">
					<GlazeTreeItem value="guides/start" label="start.md" />
				</GlazeTreeItem>
				<GlazeTreeItem value="index" label="index.md" />
			</GlazeTree>
		</DemoColumn>
	)
}
