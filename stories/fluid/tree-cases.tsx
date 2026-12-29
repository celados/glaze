import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { IconFile, IconFolder } from '../../src/components/icons'
import {
	createTreeController,
	Tree,
	TreeItem,
	type TreeItemData,
} from '../../src/components/tree'
import { button } from '../../src/stylex/button'
import { DemoColumn } from '../previews/demo-column'
import { Readout } from './input-story'

// Review states of the UI SDK Tree (docs/ui-sdk-migration/components/tree.md);
// the e2e is tests/storybook/tree.spec.ts and tests/conformance/tree.contract.ts.

const styles = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 12 },
	stage: { display: 'flex', gap: 8, flexWrap: 'wrap' },
})

const secondary = () => button({ variant: 'secondary' })

export const files: TreeItemData[] = [
	{
		value: 'app',
		label: 'app',
		children: [
			{ value: 'app/layout.tsx', label: 'layout.tsx' },
			{ value: 'app/page.tsx', label: 'page.tsx' },
			{
				value: 'app/settings',
				label: 'settings',
				children: [{ value: 'app/settings/page.tsx', label: 'page.tsx' }],
			},
		],
	},
	{
		value: 'components',
		label: 'components',
		children: [
			{ value: 'components/button.tsx', label: 'button.tsx' },
			{ value: 'components/card.tsx', label: 'card.tsx', disabled: true },
		],
	},
	{ value: 'package.json', label: 'package.json' },
	{ value: 'README.md', label: 'README.md' },
]

/** Data items; a branch expanded and a file chosen. */
export function TreeDefault(props: { collapsed?: boolean }) {
	const [value, setValue] = createSignal<string | null>('app/page.tsx')
	return (
		<DemoColumn>
			<div {...stylex.attrs(styles.column)}>
				<Tree
					aria-label="Files"
					items={files}
					defaultExpanded={props.collapsed ? [] : ['app']}
					value={value()}
					onValueChange={(next) => setValue(next)}
				/>
				<Readout name="value" label="Value">
					{value() ?? 'null'}
				</Readout>
			</div>
		</DemoColumn>
	)
}

/** Composed items with folder and file glyphs. */
export function TreeIcons() {
	return (
		<DemoColumn>
			<Tree aria-label="Project" defaultExpanded={['src']}>
				<TreeItem value="src" label="src" icon={IconFolder}>
					<TreeItem value="src/index.ts" label="index.ts" icon={IconFile} />
					<TreeItem value="src/app.tsx" label="app.tsx" icon={IconFile} />
				</TreeItem>
				<TreeItem value="package.json" label="package.json" icon={IconFile} />
			</Tree>
		</DemoColumn>
	)
}

/** `mode="multiple"`: Shift extends, Ctrl or ⌘ with A selects all. */
export function TreeMultiple() {
	const [value, setValue] = createSignal<string[]>(['package.json'])
	return (
		<DemoColumn>
			<div {...stylex.attrs(styles.column)}>
				<Tree
					aria-label="Files"
					mode="multiple"
					items={files}
					defaultExpanded={['app']}
					value={value()}
					onValueChange={(next) => setValue(next)}
				/>
				<Readout name="value" label="Value">
					{value().join(',')}
				</Readout>
			</div>
		</DemoColumn>
	)
}

/** `disabled`: every row focusable, none chosen. */
export function TreeDisabled() {
	return (
		<DemoColumn>
			<Tree
				aria-label="Files"
				items={files}
				disabled
				defaultExpanded={['app']}
			/>
		</DemoColumn>
	)
}

/** File paths, and the controller expanding and collapsing everything. */
export function TreeControllerCase() {
	const tree = createTreeController()
	return (
		<DemoColumn>
			<div {...stylex.attrs(styles.column)}>
				<div {...stylex.attrs(styles.stage)}>
					<button
						type="button"
						onClick={() => tree.expandAll()}
						{...secondary()}
					>
						Expand all
					</button>
					<button
						type="button"
						onClick={() => tree.collapseAll()}
						{...secondary()}
					>
						Collapse all
					</button>
				</div>
				<Tree
					aria-label="Paths"
					controller={tree}
					paths={['src/index.ts', 'src/lib/util.ts', 'docs/', 'README.md']}
				/>
			</div>
		</DemoColumn>
	)
}

export const stack: TreeItemData[] = [
	{
		value: 'frontend',
		label: 'Frontend',
		children: [
			{ value: 'react', label: 'React' },
			{ value: 'vue', label: 'Vue' },
			{ value: 'svelte', label: 'Svelte', disabled: true },
		],
	},
	{ value: 'node', label: 'Node' },
]

/** `checkable`: tri-state checkboxes apart from the selection. */
export function TreeCheckable() {
	const [checked, setChecked] = createSignal<string[]>(['react'])
	return (
		<DemoColumn>
			<div {...stylex.attrs(styles.column)}>
				<Tree
					aria-label="Stack"
					items={stack}
					mode="none"
					checkable
					checked={checked()}
					onCheckedChange={(next) => setChecked(next)}
					defaultExpanded={['frontend']}
				/>
				<Readout name="checked" label="Checked">
					{checked().join(',') || 'none'}
				</Readout>
			</div>
		</DemoColumn>
	)
}

export const pages: TreeItemData[] = [
	{
		value: 'guides',
		label: 'Guides',
		children: [
			{ value: 'introduction', label: 'Introduction', href: '#introduction' },
			{ value: 'theming', label: 'Theming', href: '#theming' },
		],
	},
	{ value: 'changelog', label: 'Changelog', href: '#changelog' },
]

/** Data items with `href`: the labels are links; `current` marks the page. */
export function TreeLinks() {
	const [current, setCurrent] = createSignal('introduction')
	return (
		<DemoColumn>
			<Tree
				aria-label="Docs"
				items={pages}
				mode="none"
				current={current()}
				onAction={(value) => {
					if (value !== 'guides') setCurrent(value)
				}}
			/>
		</DemoColumn>
	)
}

/** `children` as a function of the item's state (UI SDK's function form). */
export function TreeItemStateChildren() {
	return (
		<DemoColumn>
			<Tree aria-label="State" defaultExpanded={['src']}>
				<TreeItem value="src" label="src">
					{(state) => (
						<TreeItem
							value="src/state"
							label={`level ${state.level}, branch ${String(state.branch)}`}
						/>
					)}
				</TreeItem>
			</Tree>
		</DemoColumn>
	)
}

/** Native attributes and handlers on an item: they reach the `treeitem`. */
export function TreeNative() {
	const [keys, setKeys] = createSignal(0)
	return (
		<DemoColumn>
			<div {...stylex.attrs(styles.column)}>
				<Tree aria-label="Native">
					<TreeItem
						value="readme"
						label="README.md"
						id="native-readme"
						class="app-item"
						style={{ '--app-mark': '1' }}
						data-testid="native-item"
						onKeyDown={() => setKeys((n) => n + 1)}
					/>
				</Tree>
				<Readout name="keys">{keys()}</Readout>
			</div>
		</DemoColumn>
	)
}
