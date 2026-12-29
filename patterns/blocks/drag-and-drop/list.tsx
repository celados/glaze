import { Avatar } from '@celados/glaze/avatar'
import { Badge } from '@celados/glaze/badge'
import { IconGripVertical, IconMoreHorizontal } from '@celados/glaze/icons'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@celados/glaze/menu'
import { flashMoved } from '@celados/glaze/motion/dnd'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { dragHandle, dragSource } from '@celados/glaze/stylex/dnd'
import { colors, shadows, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import {
	createChange,
	createReorder,
	definePrimitive,
	type ReorderDraft,
} from '@ui-sdk/core'
import { usePart, usePrimitive } from '@ui-sdk/solid/primitive'
import { createUniqueId, For } from 'solid-js'

import { afterRender, createFlip, keepFocusOn, shared } from './shared'

// A sortable task list on UI SDK's createReorder, dragged by a handle (UI SDK's
// "Drag by a Handle"): the handle takes the press and the keys (Space picks the
// row up, arrows move it, Space drops, Escape puts it back), and a copy of the
// row follows the pointer while the row itself, dimmed, shows where it lands.
// Each row's "…" menu offers the same moves for pointer users who don't drag.

type Item = { id: string; label: string; initials: string }

export const listItems: Item[] = [
	{ id: 'task-1', label: 'Organize a team-building event', initials: 'AL' },
	{
		id: 'task-2',
		label: 'Create and maintain office inventory',
		initials: 'BK',
	},
	{ id: 'task-3', label: 'Update company website content', initials: 'CM' },
	{
		id: 'task-4',
		label: 'Plan and execute marketing campaigns',
		initials: 'DN',
	},
	{
		id: 'task-5',
		label: 'Coordinate employee training sessions',
		initials: 'EO',
	},
	{ id: 'task-6', label: 'Manage facility maintenance', initials: 'FP' },
	{ id: 'task-7', label: 'Organize customer feedback surveys', initials: 'GQ' },
	{ id: 'task-8', label: 'Coordinate travel arrangements', initials: 'HR' },
]
const byId = Object.fromEntries(listItems.map((item) => [item.id, item]))

type ListOptions = { onMoved?: (key: string) => void }

const taskList = definePrimitive({
	name: 'dnd-task-list',
	options: { onMoved: 'callback' },
	state: (_options: ListOptions) => ({
		order: listItems.map((item) => item.id),
		moving: null as ReorderDraft | null,
	}),
	api: (context) => {
		const change = createChange(context)
		const reorder = createReorder(context, {
			slot: 'row',
			key: 'order',
			draft: 'moving',
			preview: true,
			createAutoScroll: false,
			label: (key) => byId[key]?.label,
			set: (value, details) => {
				const key = context.store.get().moving?.key
				const done = change('order', value, details)
				if (done && key) context.options().onMoved?.(key)
				return done
			},
		})
		return { reorder }
	},
	slots: (slot) => ({
		root: slot({
			state: (state, { api }) => ({
				order: api.reorder.order(state),
				moving: state.moving,
			}),
			attrs: () => ({ role: 'list', 'aria-label': 'Tasks' }),
		}),
		row: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, part) => ({
				role: 'listitem',
				'data-flip': part.key,
				'data-moving': part.api.reorder.moving(state, part.key)
					? ''
					: undefined,
				'data-dragging': part.api.reorder.dragging(state, part.key)
					? ''
					: undefined,
			}),
			bind: (el, part) => part.api.reorder.bind(el, part),
		}),
		handle: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (_state, { key }) => ({
				type: 'button',
				'aria-label': `Reorder ${byId[key]?.label ?? key}`,
				style: 'touch-action:none',
			}),
			on: {
				keydown: (event, { api, key }) => void api.reorder.keydown(event, key),
				pointerdown: (event, { api, key }) =>
					api.reorder.pointerdown(event, key),
			},
		}),
	}),
})

const canHover = '@media (hover: hover) and (pointer: fine)'
const preview = ':is([data-drag-preview])'
const lifted = ':is([data-moving]:not([data-dragging]))'

const s = stylex.create({
	list: {
		boxSizing: 'border-box',
		width: '100%',
		maxWidth: 480,
		display: 'flex',
		flexDirection: 'column',
		margin: 0,
		padding: 4,
		listStyle: 'none',
		borderRadius: shape.container,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	row: {
		position: 'relative',
		borderRadius: shape.item,
		// The copy under the pointer takes the background the row has when the
		// drag starts (written inline), so the row's own is the card and the
		// hover and pick-up tints are layered over it.
		backgroundColor: colors.card,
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
	},
	content: {
		display: 'grid',
		gridTemplateColumns: 'auto 1fr auto auto',
		alignItems: 'center',
		columnGap: 6,
		minHeight: 36,
		paddingInline: 4,
	},
	meta: { display: 'flex', alignItems: 'center', gap: 8 },
	help: {
		position: 'absolute',
		width: 1,
		height: 1,
		overflow: 'hidden',
		clipPath: 'inset(50%)',
		whiteSpace: 'nowrap',
	},
})

const icon = () => buttonStyle().icon()

/** The sortable task list: drag a row by its handle, or use its Move menu. */
export function DragAndDropList() {
	let root: HTMLElement | undefined
	const help = createUniqueId()
	const rows = new Map<string, HTMLElement>()
	const flash = (key: string) =>
		afterRender(() => {
			const row = rows.get(key)
			if (row) flashMoved(row)
		})
	const handle = usePrimitive(taskList, () => ({ onMoved: flash }))

	/** A Move menu action: the move at once, then focus back on its trigger. */
	const move = (key: string, index: number) => {
		if (!handle.api.reorder.move(key, index)) return
		afterRender(() => {
			const row = rows.get(key)
			if (!row) return
			flashMoved(row)
			keepFocusOn(row.querySelector<HTMLElement>('[aria-haspopup="menu"]'))
		})
	}

	return (
		<>
			<span id={help} {...stylex.attrs(s.help)}>
				Press Space to pick the task up, the arrow keys to move it, and Space
				again to drop it.
			</span>
			{usePart(
				handle,
				'root',
				undefined,
				{
					ref: (el: HTMLElement) => (root = el),
					...stylex.attrs(s.list),
					children: (state: {
						order: string[]
						moving: ReorderDraft | null
					}) => {
						createFlip(
							() => root,
							() => state.order.join(),
						)
						return (
							<For each={state.order}>
								{(key, index) => {
									const item = byId[key]!
									const first = () => index() === 0
									const last = () => index() === state.order.length - 1
									return usePart(
										handle,
										'row',
										() => ({ value: key }),
										{
											ref: (el: HTMLElement) => rows.set(key, el),
											...stylex.attrs(s.row),
											children: (
												<div
													{...dragSource(
														{
															dragging:
																!!state.moving?.pointer &&
																state.moving.keys.includes(key),
														},
														s.content,
													)}
												>
													{usePart(
														handle,
														'handle',
														() => ({ value: key }),
														{
															'aria-describedby': help,
															...dragHandle(),
															children: (
																<IconGripVertical
																	{...icon()}
																	aria-hidden="true"
																/>
															),
														},
														'button',
													)}
													<span {...stylex.attrs(shared.grow)}>
														{item.label}
													</span>
													<span {...stylex.attrs(s.meta)}>
														<Badge>1</Badge>
														<Avatar
															name={item.label}
															initials={item.initials}
															size="sm"
															color="info"
														/>
														<Badge variant="dot" color="gray">
															Todo
														</Badge>
													</span>
													<Menu
														onAction={(value) => {
															const at = index()
															const to =
																value === 'top'
																	? 0
																	: value === 'up'
																		? at - 1
																		: value === 'down'
																			? at + 1
																			: state.order.length - 1
															move(key, to)
														}}
													>
														<MenuTrigger
															render={(trigger) => (
																<button
																	{...trigger}
																	type="button"
																	aria-label={`Move ${item.label}`}
																	{...button({
																		variant: 'ghost',
																		iconOnly: true,
																		size: 'compact',
																	})}
																>
																	<IconMoreHorizontal
																		{...icon()}
																		aria-hidden="true"
																	/>
																</button>
															)}
														/>
														<MenuContent
															align="end"
															aria-label={`Move ${item.label}`}
														>
															<MenuItem
																value="top"
																label="Move to top"
																disabled={first()}
															/>
															<MenuItem
																value="up"
																label="Move up"
																disabled={first()}
															/>
															<MenuItem
																value="down"
																label="Move down"
																disabled={last()}
															/>
															<MenuItem
																value="bottom"
																label="Move to bottom"
																disabled={last()}
															/>
														</MenuContent>
													</Menu>
												</div>
											),
										},
										'li',
									)
								}}
							</For>
						)
					},
				},
				'ul',
			)}
		</>
	)
}
