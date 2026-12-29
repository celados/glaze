import { IconChevronRight, IconMoreHorizontal } from '@celados/glaze/icons'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@celados/glaze/menu'
import { flashMoved } from '@celados/glaze/motion/dnd'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { dragSource, dropOutline } from '@celados/glaze/stylex/dnd'
import { brand, colors, shadows, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import {
	createChange,
	createRovingFocus,
	createTreeReorder,
	css,
	definePrimitive,
	subtreeEnd,
	type TreeReorderDraft,
	type TreeReorderRow,
} from '@ui-sdk/core'
import {
	usePart,
	usePrimitive,
	type PrimitiveHandle,
} from '@ui-sdk/solid/primitive'
import { createUniqueId, For, Show } from 'solid-js'

import { afterRender, createFlip, keepFocusOn, shared } from './shared'

// A tree on UI SDK's createTreeReorder: a row moves with everything under it,
// up and down between the others and sideways to change its level. The rows
// live flat, in reading order with their depth; a closed item's rows are left
// out of the render and kept in the data. Drafts take no children: the row the
// move would land under is outlined, in the warning tone when it is a draft,
// and such a drop is refused. Each row's "…" menu moves it without a drag.

const indentPerLevel = 20

type Node = { label: string; draft?: boolean }
export const treeNodes: Record<string, Node> = {
	'1': { label: 'Item 1' },
	'1.1': { label: 'Item 1.1' },
	'1.2': { label: 'Item 1.2' },
	'1.3': { label: 'Item 1.3 (draft)', draft: true },
	'2': { label: 'Item 2' },
	'2.1': { label: 'Item 2.1' },
	'2.1.1': { label: 'Item 2.1.1' },
	'2.2': { label: 'Item 2.2' },
	'3': { label: 'Item 3' },
	'4': { label: 'Item 4 (draft)', draft: true },
}

const row = (key: string, depth: number): TreeReorderRow => ({ key, depth })

/** The row's parent in `rows`: the nearest row above it one level up. */
const parentOf = (rows: readonly TreeReorderRow[], index: number) => {
	const depth = rows[index]?.depth ?? 0
	for (let i = index - 1; i >= 0; i--)
		if (rows[i]!.depth < depth) return rows[i]!.key
	return null
}

/** The sibling before or after the row at `index`, or -1. */
const sibling = (
	rows: readonly TreeReorderRow[],
	index: number,
	step: -1 | 1,
) => {
	const depth = rows[index]!.depth
	if (step === 1) {
		const next = subtreeEnd(rows as TreeReorderRow[], index)
		return rows[next]?.depth === depth ? next : -1
	}
	for (let i = index - 1; i >= 0; i--) {
		if (rows[i]!.depth < depth) return -1
		if (rows[i]!.depth === depth) return i
	}
	return -1
}

type TreeOptions = { onMoved?: (key: string) => void }
type Visible = TreeReorderRow & { parent: boolean; open: boolean }

const outline = definePrimitive({
	name: 'dnd-tree',
	options: { onMoved: 'callback' },
	state: (_options: TreeOptions) => ({
		rows: [
			row('1', 0),
			row('1.1', 1),
			row('1.2', 1),
			row('1.3', 1),
			row('2', 0),
			row('2.1', 1),
			row('2.1.1', 2),
			row('2.2', 1),
			row('3', 0),
			row('4', 0),
		],
		open: ['1', '2'] as string[],
		moving: null as TreeReorderDraft | null,
		focused: null as string | null,
	}),
	api: (context) => {
		const change = createChange(context)
		const setOpen = (key: string, open: boolean) => {
			const current = context.store.get().open
			if (current.includes(key) === open) return
			context.store.set({
				open: open ? [...current, key] : current.filter((k) => k !== key),
			})
		}
		const tree = createTreeReorder(context, {
			key: 'rows',
			draft: 'moving',
			indent: () => indentPerLevel,
			preview: true,
			createAutoScroll: false,
			label: (key) => treeNodes[key]?.label,
			set: (value, details) => {
				// Drafts take no children.
				if (details.parent && treeNodes[details.parent]?.draft) return false
				if (!change('rows', value, details)) return false
				if (details.parent) setOpen(details.parent, true)
				context.options().onMoved?.(details.key)
				return true
			},
		})
		const roving = createRovingFocus(context, { slot: 'row', key: 'focused' })
		return { tree, roving, setOpen, get: () => context.store.get() }
	},
	slots: (slot) => ({
		root: slot({
			state: (state, { api }) => {
				const rows = api.tree.rows(state)
				// The rows of a closed item are left out; the moving rows stay in.
				const visible: Visible[] = []
				let hiddenBelow = Infinity
				const moving = state.moving?.keys ?? []
				rows.forEach((current, index) => {
					if (current.depth > hiddenBelow && !moving.includes(current.key))
						return
					if (current.depth <= hiddenBelow) hiddenBelow = Infinity
					const parent = (rows[index + 1]?.depth ?? -1) > current.depth
					const open = state.open.includes(current.key)
					visible.push({ ...current, parent, open })
					if (parent && !open) hiddenBelow = current.depth
				})
				const at = state.moving
					? rows.findIndex((r) => r.key === state.moving!.key)
					: -1
				return {
					rows: visible,
					moving: state.moving,
					target: at < 0 ? null : parentOf(rows, at),
				}
			},
			attrs: () => ({ role: 'tree', 'aria-label': 'Items' }),
		}),
		row: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, part) => {
				const rows = part.api.tree.rows(state)
				const index = rows.findIndex((r) => r.key === part.key)
				const depth = rows[index]?.depth ?? 0
				const parent = (rows[index + 1]?.depth ?? -1) > depth
				return {
					role: 'treeitem',
					'aria-level': String(depth + 1),
					'aria-expanded': parent
						? String(state.open.includes(part.key))
						: undefined,
					'aria-selected': String(part.api.tree.moving(state, part.key)),
					tabindex: part.api.roving.tabIndex(state, part),
					'data-flip': part.key,
					'data-moving': part.api.tree.moving(state, part.key) ? '' : undefined,
					'data-dragging': part.api.tree.dragging(state, part.key)
						? ''
						: undefined,
					style: css({
						'--depth': depth,
						'touch-action': 'none',
						'user-select': 'none',
					}),
				}
			},
			on: {
				keydown: (event, { el, api, key }) => {
					// Keys on the row's own buttons stay theirs.
					if (!el || event.target !== el) return
					if (api.tree.keydown(event, key)) return
					const { open: opened, rows } = api.get()
					const open = opened.includes(key)
					if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
						const index = rows.findIndex((r) => r.key === key)
						const parent =
							(rows[index + 1]?.depth ?? -1) > (rows[index]?.depth ?? 0)
						if (parent && open === (event.key === 'ArrowLeft')) {
							event.preventDefault()
							api.setOpen(key, !open)
							return
						}
						// Right on an open parent goes to its first child; Left on a
						// child goes to its parent (the tree pattern's arrows).
						const to =
							event.key === 'ArrowRight'
								? parent
									? rows[index + 1]!.key
									: null
								: parentOf(rows, index)
						const row =
							to &&
							el
								.closest('[role="tree"]')
								?.querySelector<HTMLElement>(`[data-flip="${to}"]`)
						if (row) {
							event.preventDefault()
							row.focus()
							return
						}
					}
					api.roving.keydown(event, el)
				},
				pointerdown: (event, { api, key }) => {
					if ((event.target as Element).closest('button')) return
					api.tree.pointerdown(event, key)
				},
			},
			bind: (el, part) => {
				const cleanups = [
					part.api.roving.bind(el, part),
					part.api.tree.bind(el, part.key),
				]
				return () => cleanups.forEach((cleanup) => cleanup())
			},
		}),
	}),
})

type Tree = PrimitiveHandle<typeof outline>
type TreeState = {
	rows: Visible[]
	moving: TreeReorderDraft | null
	target: string | null
}

const canHover = '@media (hover: hover) and (pointer: fine)'
const preview = ':is([data-drag-preview])'
const lifted = ':is([data-moving]:not([data-dragging]))'

const s = stylex.create({
	tree: {
		boxSizing: 'border-box',
		display: 'flex',
		flexDirection: 'column',
		width: 300,
		padding: 8,
		borderRadius: shape.container,
		backgroundColor: colors.muted,
	},
	row: {
		position: 'relative',
		display: 'flex',
		alignItems: 'center',
		gap: 4,
		minHeight: 32,
		paddingInlineEnd: 4,
		// The depth comes from the primitive (`--depth`).
		paddingInlineStart: `calc(var(--depth, 0) * ${indentPerLevel}px)`,
		borderRadius: shape.item,
		// The copy under the pointer takes the row's background inline, so the
		// row's own is the tree's and the tints are layered over it.
		backgroundColor: colors.muted,
		backgroundImage: {
			default: null,
			':hover': {
				default: null,
				[canHover]: `linear-gradient(${colors.hover}, ${colors.hover})`,
			},
			[lifted]: `linear-gradient(${colors.selectedFill}, ${colors.selectedFill})`,
			[preview]: 'none',
		},
		boxShadow: { default: null, [preview]: shadows.shadow5 },
		cursor: { default: null, [preview]: 'grabbing' },
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: -2,
		transitionProperty: 'padding-inline-start',
		transitionDuration: '120ms',
	},
	toggle: { flexShrink: 0 },
	chevron: { transitionProperty: 'transform', transitionDuration: '120ms' },
	chevronOpen: { transform: 'rotate(90deg)' },
	spacer: { width: 28, flexShrink: 0 },
})

const icon = (...styles: stylex.StyleXStyles[]) => buttonStyle().icon(...styles)
const ghost = (...styles: stylex.StyleXStyles[]) =>
	button({ variant: 'ghost', iconOnly: true, size: 'compact' }, ...styles)

function TreeRow(props: { tree: Tree; state: TreeState; row: Visible }) {
	const key = () => props.row.key
	const node = () => treeNodes[key()]!
	const pointerDragging = () =>
		!!props.state.moving?.pointer && props.state.moving.keys.includes(key())
	const target = () => props.state.target === key()

	/** A Move menu action through `tree.move`, which keeps to the rules. */
	const act = (value: string) => {
		const rows = props.tree.state.rows
		const index = rows.findIndex((r) => r.key === key())
		const depth = rows[index]!.depth
		const after = (i: number) => rows[subtreeEnd(rows, i)]?.key ?? null
		let done = false
		if (value === 'up') {
			const before = sibling(rows, index, -1)
			if (before >= 0)
				done = props.tree.api.tree.move(key(), rows[before]!.key, depth)
		} else if (value === 'down') {
			const next = sibling(rows, index, 1)
			if (next >= 0) done = props.tree.api.tree.move(key(), after(next), depth)
		} else if (value === 'indent') {
			done = props.tree.api.tree.move(key(), after(index), depth + 1)
		} else if (value === 'outdent') {
			const parent = rows.findIndex((r) => r.key === parentOf(rows, index))
			if (parent >= 0)
				done = props.tree.api.tree.move(key(), after(parent), depth - 1)
		}
		if (!done) return
		afterRender(() => {
			const element = document.querySelector<HTMLElement>(
				`[role="treeitem"][data-flip="${key()}"]`,
			)
			if (!element) return
			flashMoved(element)
			keepFocusOn(element.querySelector<HTMLElement>('[aria-haspopup="menu"]'))
		})
	}
	const rows = () => props.tree.state.rows
	const index = () => rows().findIndex((r) => r.key === key())
	const previous = () => {
		const at = sibling(rows(), index(), -1)
		return at < 0 ? undefined : rows()[at]!.key
	}

	return usePart(
		props.tree,
		'row',
		() => ({ value: key() }),
		{
			// A getter: the props object is read once, the class follows the drag.
			get class() {
				return dragSource({ dragging: pointerDragging(), grab: true }, s.row)
					.class
			},
			children: (
				<>
					<Show
						when={props.row.parent}
						fallback={<span {...stylex.props(s.spacer)} />}
					>
						<button
							type="button"
							tabindex="-1"
							aria-label={`${props.row.open ? 'Collapse' : 'Expand'} ${node().label}`}
							onClick={() => props.tree.api.setOpen(key(), !props.row.open)}
							{...ghost(s.toggle)}
						>
							<IconChevronRight
								{...icon(s.chevron, props.row.open && s.chevronOpen)}
								aria-hidden="true"
							/>
						</button>
					</Show>
					<span {...stylex.props(shared.grow)}>{node().label}</span>
					<Menu onAction={(value) => act(String(value))}>
						<MenuTrigger
							render={(trigger) => (
								<button
									{...trigger}
									type="button"
									aria-label={`Move ${node().label}`}
									{...ghost()}
								>
									<IconMoreHorizontal {...icon()} aria-hidden="true" />
								</button>
							)}
						/>
						<MenuContent align="end" aria-label={`Move ${node().label}`}>
							<MenuItem value="up" label="Move up" disabled={!previous()} />
							<MenuItem
								value="down"
								label="Move down"
								disabled={sibling(rows(), index(), 1) < 0}
							/>
							<MenuItem
								value="indent"
								label="Indent (into item above)"
								disabled={!previous() || !!treeNodes[previous()!]?.draft}
							/>
							<MenuItem
								value="outdent"
								label="Outdent"
								disabled={props.row.depth === 0}
							/>
						</MenuContent>
					</Menu>
					<Show when={target()}>
						<div
							{...dropOutline({
								indent: props.row.depth * indentPerLevel,
								tone: node().draft ? 'blocked' : 'default',
							})}
						/>
					</Show>
				</>
			),
		},
		'div',
	)
}

/** The tree: drag a row up, down or sideways, or use its Move menu. */
export function DragAndDropTree() {
	let root: HTMLElement | undefined
	const help = createUniqueId()
	const flash = (key: string) =>
		afterRender(() => {
			const element = root?.querySelector<HTMLElement>(
				`[role="treeitem"][data-flip="${key}"]`,
			)
			if (element) flashMoved(element)
		})
	const handle = usePrimitive(outline, () => ({ onMoved: flash }))
	return (
		<>
			<span id={help} hidden>
				Press Space to pick the item up, Up and Down to move it, Left and Right
				to change its level, and Space again to drop it.
			</span>
			{usePart(
				handle,
				'root',
				undefined,
				{
					ref: (el: HTMLElement) => (root = el),
					'aria-describedby': help,
					...stylex.props(s.tree),
					children: (state: TreeState) => {
						createFlip(
							() => root,
							() => state.rows.map((r) => `${r.key}:${r.depth}`).join(),
						)
						return (
							<For each={state.rows} keyed={(r) => r.key}>
								{(current) => (
									<TreeRow tree={handle} state={state} row={current()} />
								)}
							</For>
						)
					},
				},
				'div',
			)}
		</>
	)
}
