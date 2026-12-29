import { dynamic, type JSX } from '@solidjs/web'
import * as Sdk from '@ui-sdk/solid/tree'
import {
	createContext,
	For,
	omit,
	Show,
	useContext,
	type ComponentProps,
} from 'solid-js'

import type { IconComponent, IconComponentProps } from '../primitives/icon'
import type { StyleArg } from '../stylex/compose'
import type { TreeStyleOptions } from '../stylex/tree'

import { withStyleX } from '../stylex/compose'
import { treeStyle } from '../stylex/tree'
import { IconChevronRight } from './icons'

/** A glyph is decoration: hidden from assistive technology. */
const decorative = { 'aria-hidden': 'true' } as IconComponentProps

// The Fluid tree on UI SDK's Tree (docs/ui-sdk-migration/components/tree.md):
// a hierarchy of rows with expandable branches. UI SDK owns the `tree` and
// `treeitem` roles with levels and positions, one roving tab stop, the arrow
// keys (expand, collapse, enter, leave), typeahead, `*` and Alt+arrows,
// selection (single or `mode="multiple"`), checkboxes, the current page,
// loading children, and the group's presence and measured height. Glaze adds
// the look: rows indented by level, a chevron that turns, the soft hover, the
// chosen row's stronger background, the keyboard ring, and the group sliding
// open in CSS. Built from public layers only: `primitives/tree`, `stylex/tree`.

export {
	createTreeController,
	treeFromPaths,
	type TreeController,
	type TreeExpandedChangeReason,
	type TreeItemData,
	type TreeItemState,
	type TreeValueChangeReason,
} from '@ui-sdk/solid/tree'

type SizeName = NonNullable<TreeStyleOptions['size']>

/**
 * Whether the tree has `checkable`: rows render UI SDK's `TreeItemCheckbox`
 * only then (it renders, unchecked, in any tree).
 */
const CheckableContext = createContext<() => boolean>(() => false)

type TreeOwn = {
	/** Pins the rows to one density step; omitted, they follow the size theme. */
	size?: SizeName
	/** StyleX overrides for the tree, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `Tree` props verbatim (docs: `@ui-sdk/solid` `components/tree.md`):
 * `items` or `paths` (the whole hierarchy; Glaze's rows when there are no
 * children), `mode`, `value` / `defaultValue` / `onValueChange`, `activation`,
 * `expanded` / `defaultExpanded` / `onExpandedChange`, `expandOnPress`,
 * `checkable` and its `checked` props, `onAction`, `loadChildren`, `current`,
 * `onHighlight`, `disabled`, `keepMounted`, `hiddenUntilFound`, `controller`
 * (`createTreeController()`), `render`, and the tree's native attributes (name
 * it with `aria-label`). `children` are `TreeItem`s.
 */
export type TreeProps<Mode extends Sdk.TreeMode = 'single'> = Omit<
	ComponentProps<typeof Sdk.Tree<Mode>>,
	keyof TreeOwn
> &
	TreeOwn

/** Fluid Functionalism tree: one tab stop, rows that expand and collapse. */
export function Tree<Mode extends Sdk.TreeMode = 'single'>(
	props: TreeProps<Mode>,
) {
	const rest = omit(
		props as Record<string, unknown>,
		'size',
		'styles',
		'class',
		'style',
		'children',
	) as ComponentProps<typeof Sdk.Tree<Mode>>
	const look = () => treeStyle({ size: props.size })
	const rows = () => {
		const children = props.children
		if (children !== undefined) return children as JSX.Element
		const items = props.items ?? Sdk.treeFromPaths(props.paths ?? [])
		return <TreeDataRows items={items} />
	}
	return (
		<Sdk.Tree<Mode>
			{...rest}
			{...withStyleX(() => look().root(props.styles), props)}
		>
			<CheckableContext value={() => props.checkable === true}>
				{rows()}
			</CheckableContext>
		</Sdk.Tree>
	)
}

/** The tree's data as Glaze rows, branches holding their children. */
function TreeDataRows(props: { items: Sdk.TreeItemData[] }) {
	return <For each={props.items}>{(item) => <TreeDataRow item={item} />}</For>
}

/**
 * One data item as a row: every field of UI SDK's `TreeItemData` (`value`,
 * `label`, `disabled`, `children`, `href`) means what it means there.
 */
function TreeDataRow(props: { item: Sdk.TreeItemData }) {
	const item = props.item
	const nested = item.children
	// The nested rows render inside the group, read lazily as JSX children are.
	const row: TreeItemProps = nested
		? {
				value: item.value,
				label: item.label,
				disabled: item.disabled,
				branch: true,
				get children() {
					return <TreeDataRows items={nested} />
				},
			}
		: { value: item.value, label: item.label, disabled: item.disabled }
	return treeRow(row, () => item.href)
}

type TreeItemOwn = {
	/** A glyph before the label (a folder, a file). */
	icon?: IconComponent
	/** StyleX overrides for the row (the label), composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `TreeItem` props verbatim (`value`, `label` (the row's text, and
 * what typeahead matches), `branch` (children that load later), `disabled`,
 * `render`, and the item's native attributes: `class`, `style`, `id`, `data-*`,
 * `aria-*` and handlers all land on the `treeitem`), plus Glaze's data props.
 * `children` are the item's own `TreeItem`s, or UI SDK's function of the item's
 * state returning them: with any, Glaze puts them in a `TreeGroup` and the item
 * is a branch. With `checkable` on the tree, the row shows UI SDK's
 * `TreeItemCheckbox`. Free-form rows use `@ui-sdk/solid/tree`.
 */
export type TreeItemProps = Omit<
	ComponentProps<typeof Sdk.TreeItem>,
	keyof TreeItemOwn
> &
	TreeItemOwn

/**
 * A row: the chevron of a branch (a leaf keeps its slot), the checkbox with
 * `checkable`, an optional glyph, the label; muted until hovered or chosen. Its
 * children slide open beneath it.
 */
export function TreeItem(props: TreeItemProps) {
	return treeRow(props)
}

/** The row, and for a data item with `href`, its label as a link. */
function treeRow(props: TreeItemProps, href?: () => string | undefined) {
	const rest = omit(props, 'icon', 'styles', 'class', 'style', 'children')
	const Icon = dynamic(() => props.icon)
	const look = treeStyle()
	const checkable = useContext(CheckableContext)
	// Nested items render inside the group, under this item: read whether there
	// are any without rendering them here.
	const hasChildren = () => 'children' in props
	const link = () => href?.()
	// UI SDK's label rendered as a link (tree.md, "Links"): the item keeps the
	// tab stop, and Enter or a press follows the link.
	const asLink = (label: Record<string, unknown>) => (
		<a {...label} href={link()} />
	)
	return (
		<Sdk.TreeItem {...rest} {...withStyleX(() => look.item(), props)}>
			{(state: Sdk.TreeItemState) => {
				// The children (or UI SDK's function of the item's state) render
				// inside the group, read when the group renders them.
				const nested = () => {
					const children = props.children
					return typeof children === 'function' ? children(state) : children
				}
				return (
					<>
						<Sdk.TreeItemLabel
							{...withStyleX(() => look.row(props.styles), {})}
							render={link() ? asLink : undefined}
						>
							<Sdk.TreeItemIndicator {...look.indicator()}>
								<IconChevronRight aria-hidden="true" {...look.glyph()} />
							</Sdk.TreeItemIndicator>
							<Show when={checkable()}>
								<Sdk.TreeItemCheckbox {...look.checkbox()}>
									<svg
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										stroke-width="2"
										stroke-linecap="round"
										stroke-linejoin="round"
										aria-hidden="true"
										{...look.mark()}
									>
										<path
											d="M6 12L10 16L18 8"
											pathLength="1"
											{...look.checkPath()}
										/>
									</svg>
									<svg
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										stroke-width="2"
										stroke-linecap="round"
										aria-hidden="true"
										{...look.mark()}
									>
										<path d="M7 12H17" pathLength="1" {...look.dashPath()} />
									</svg>
								</Sdk.TreeItemCheckbox>
							</Show>
							<Show when={props.icon}>
								<Icon {...decorative} {...look.icon()} />
							</Show>
							<span {...look.text()}>{props.label ?? props.value}</span>
						</Sdk.TreeItemLabel>
						<Show when={hasChildren()}>
							<Sdk.TreeGroup {...look.group()}>{nested()}</Sdk.TreeGroup>
						</Show>
					</>
				)
			}}
		</Sdk.TreeItem>
	)
}
