import { Avatar } from '@celados/glaze/avatar'
import { IconMoreHorizontal } from '@celados/glaze/icons'
import {
	Menu,
	MenuContent,
	MenuGroup,
	MenuGroupLabel,
	MenuItem,
	MenuSeparator,
	MenuTrigger,
} from '@celados/glaze/menu'
import { flashMoved } from '@celados/glaze/motion/dnd'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { dragSource, dropTarget } from '@celados/glaze/stylex/dnd'
import {
	brand,
	colors,
	shadows,
	shape,
	size,
} from '@celados/glaze/tokens.stylex'
import * as violet from '@celados/glaze/tokens/brands/violet.stylex'
import * as stylex from '@stylexjs/stylex'
import {
	createChange,
	createReorder,
	createTransfer,
	definePrimitive,
	type ReorderDraft,
	type TransferDraft,
	type TransferLists,
} from '@ui-sdk/core'
import {
	usePart,
	usePrimitive,
	type PrimitiveHandle,
} from '@ui-sdk/solid/primitive'
import { For, Show } from 'solid-js'

import { afterRender, createFlip, keepFocusOn, shared } from './shared'

// A board on UI SDK's createTransfer (cards within and between columns) and
// createReorder (the columns, dragged by their header). Cards are "implied"
// draggables: the whole card drags, and Space on a focused card picks it up
// (Up and Down place it, Left and Right change column). A card's "…" menu and
// a column's "…" menu offer the same moves without a drag.

type Person = { name: string; role: string }

const person = (name: string, role: string): Person => ({ name, role })

export const people: Record<string, Person> = {
	p1: person('Ada Lovelace', 'Analytical engineer'),
	p2: person('Grace Hopper', 'Compiler lead'),
	p3: person('Alan Turing', 'Research'),
	p4: person('Edsger Dijkstra', 'Algorithms'),
	p5: person('Barbara Liskov', 'Abstractions'),
	p6: person('Donald Knuth', 'Typesetting'),
	p7: person('Margaret Hamilton', 'Flight software'),
	p8: person('Ken Thompson', 'Operating systems'),
	p9: person('Radia Perlman', 'Networking'),
}

export const columnTitles: Record<string, string> = {
	confluence: 'Confluence',
	jira: 'Jira',
	trello: 'Trello',
	loom: 'Loom',
}

type BoardOptions = {
	onCardMoved?: (key: string) => void
	onColumnMoved?: (key: string) => void
}

const board = definePrimitive({
	name: 'dnd-board',
	options: { onCardMoved: 'callback', onColumnMoved: 'callback' },
	state: (_options: BoardOptions) => ({
		columns: Object.keys(columnTitles),
		lists: {
			confluence: ['p1', 'p2', 'p3', 'p4'],
			jira: ['p5', 'p6', 'p7'],
			trello: ['p8', 'p9'],
			loom: [],
		} as TransferLists,
		columnDraft: null as ReorderDraft | null,
		cardDraft: null as TransferDraft | null,
	}),
	api: (context) => {
		const change = createChange(context)
		const columns = createReorder(context, {
			slot: 'column',
			key: 'columns',
			draft: 'columnDraft',
			orientation: () => 'horizontal',
			preview: true,
			label: (key) => columnTitles[key],
			set: (value, details) => {
				const key = context.store.get().columnDraft?.key
				const done = change('columns', value, details)
				if (done && key) context.options().onColumnMoved?.(key)
				return done
			},
		})
		const cards = createTransfer(context, {
			key: 'lists',
			draft: 'cardDraft',
			order: () => context.store.get().columns,
			label: (key) => people[key]?.name,
			listLabel: (list) => columnTitles[list],
			set: (value, details) => {
				const done = change('lists', value, details)
				if (done) context.options().onCardMoved?.(details.key)
				return done
			},
		})
		return { columns, cards }
	},
	slots: (slot) => ({
		root: slot({
			state: (state, { api }) => ({
				columns: api.columns.order(state),
				lists: api.cards.lists(state),
				cardDraft: state.cardDraft,
				columnDraft: state.columnDraft,
			}),
		}),
		column: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, part) => ({
				'aria-label': columnTitles[part.key],
				'data-flip': part.key,
				'data-dragging': part.api.columns.dragging(state, part.key)
					? ''
					: undefined,
			}),
			bind: (el, part) => part.api.columns.bind(el, part),
		}),
		header: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: () => ({ style: 'touch-action:none;user-select:none' }),
			on: {
				// The header drags its column; its "…" button keeps its own press.
				pointerdown: (event, { api, key }) => {
					if ((event.target as Element).closest('button')) return
					api.columns.pointerdown(event, key)
				},
			},
		}),
		cards: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (_state, { key }) => ({
				role: 'list',
				'aria-label': `${columnTitles[key]} cards`,
			}),
			bind: (el, part) => part.api.cards.bindList(el, part.key),
		}),
		card: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, part) => ({
				role: 'listitem',
				tabindex: '0',
				'aria-roledescription': 'draggable card',
				'data-flip': part.key,
				'data-moving': part.api.cards.moving(state, part.key) ? '' : undefined,
				'data-dragging': part.api.cards.dragging(state, part.key)
					? ''
					: undefined,
				style: 'touch-action:none;user-select:none',
			}),
			on: {
				// Keys and presses on the card's own "…" button stay the button's.
				keydown: (event, { el, api, key }) => {
					if (event.target === el) api.cards.keydown(event, key)
				},
				pointerdown: (event, { api, key }) => {
					if ((event.target as Element).closest('button')) return
					api.cards.pointerdown(event, key)
				},
			},
			bind: (el, part) => part.api.cards.bindItem(el, part.key),
		}),
	}),
})

type Board = PrimitiveHandle<typeof board>
type BoardState = {
	columns: string[]
	lists: TransferLists
	cardDraft: TransferDraft | null
	columnDraft: ReorderDraft | null
}

const canHover = '@media (hover: hover) and (pointer: fine)'
const preview = ':is([data-drag-preview])'
const lifted = ':is([data-moving]:not([data-dragging]))'
const cardGap = 8

const s = stylex.create({
	scroller: { width: '100%', maxWidth: '100%' },
	board: {
		display: 'flex',
		gap: 16,
		width: 'max-content',
		marginInline: 'auto',
		padding: 8,
	},
	column: {
		display: 'flex',
		flexDirection: 'column',
		flexShrink: 0,
		width: 250,
		borderRadius: shape.container,
		backgroundColor: colors.muted,
		boxShadow: { default: null, [preview]: shadows.shadow5 },
	},
	columnInner: {
		display: 'flex',
		flexDirection: 'column',
		flexGrow: 1,
		minHeight: 0,
	},
	header: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingBlockStart: 8,
		paddingInline: 12,
		color: colors.mutedForeground,
		fontSize: size.caption,
		fontWeight: 600,
		cursor: 'grab',
	},
	columnScroll: { maxHeight: 460 },
	cards: {
		boxSizing: 'border-box',
		display: 'flex',
		flexDirection: 'column',
		gap: cardGap,
		padding: 8,
		minHeight: 64,
	},
	card: {
		position: 'relative',
		display: 'grid',
		gridTemplateColumns: 'auto 1fr auto',
		alignItems: 'center',
		columnGap: 8,
		padding: 8,
		borderRadius: shape.item,
		backgroundColor: {
			default: colors.card,
			':hover': { default: null, [canHover]: colors.background },
		},
		backgroundImage: {
			default: null,
			[lifted]: `linear-gradient(${colors.selectedFill}, ${colors.selectedFill})`,
		},
		boxShadow: { default: shadows.shadow2, [preview]: shadows.shadow5 },
		cursor: { default: null, [preview]: 'grabbing' },
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 1,
	},
	name: { fontWeight: 500 },
	role: { color: colors.mutedForeground, fontSize: size.caption },
	menuColumn: { alignSelf: 'start' },
})

const icon = () => buttonStyle().icon()
const ghost = () =>
	button({ variant: 'ghost', iconOnly: true, size: 'compact' })

function BoardCard(props: {
	board: Board
	state: BoardState
	id: string
	column: string
	scope: () => HTMLElement | undefined
}) {
	const who = () => people[props.id]!
	const list = () => props.state.lists[props.column] ?? []
	const index = () => list().indexOf(props.id)
	const others = () => props.state.columns.filter((c) => c !== props.column)
	const pointerDragging = () =>
		!!props.state.cardDraft?.pointer && props.state.cardDraft.key === props.id
	const move = (column: string, to: number) => {
		const remounts = column !== props.column
		if (!props.board.api.cards.move(props.id, column, to)) return
		// The board's onCardMoved flashes the card; this only places focus.
		afterRender(() => {
			const trigger = props
				.scope()
				?.querySelector<HTMLElement>(
					`[data-flip="${props.id}"] [aria-haspopup="menu"]`,
				)
			// A card that changed column remounted, so the menu's focus return
			// landed elsewhere: take it back to the moved card unconditionally.
			if (remounts) trigger?.focus()
			else keepFocusOn(trigger)
		})
	}
	return usePart(
		props.board,
		'card',
		() => ({ value: props.id }),
		{
			// A getter: the props object is read once, the class follows the drag.
			get class() {
				return dragSource({ grab: true, dragging: pointerDragging() }, s.card)
					.class
			},
			children: (
				<>
					<Avatar name={who().name} size="md" color={violet.system} />
					<span {...stylex.attrs(shared.grow)}>
						<div {...stylex.attrs(s.name)}>{who().name}</div>
						<div {...stylex.attrs(s.role)}>{who().role}</div>
					</span>
					<span {...stylex.attrs(s.menuColumn)}>
						<Menu
							onAction={(value) => {
								const at = index()
								const last = list().length - 1
								if (value === 'top') move(props.column, 0)
								else if (value === 'up') move(props.column, at - 1)
								else if (value === 'down') move(props.column, at + 1)
								else if (value === 'bottom') move(props.column, last)
								else
									move(
										String(value),
										props.state.lists[String(value)]?.length ?? 0,
									)
							}}
						>
							<MenuTrigger
								render={(trigger) => (
									<button
										{...trigger}
										type="button"
										aria-label={`Move ${who().name}`}
										{...ghost()}
									>
										<IconMoreHorizontal {...icon()} aria-hidden="true" />
									</button>
								)}
							/>
							<MenuContent align="end" aria-label={`Move ${who().name}`}>
								<MenuGroup>
									<MenuGroupLabel>Reorder</MenuGroupLabel>
									<MenuItem
										value="top"
										label="Move to top"
										disabled={index() === 0}
									/>
									<MenuItem
										value="up"
										label="Move up"
										disabled={index() === 0}
									/>
									<MenuItem
										value="down"
										label="Move down"
										disabled={index() === list().length - 1}
									/>
									<MenuItem
										value="bottom"
										label="Move to bottom"
										disabled={index() === list().length - 1}
									/>
								</MenuGroup>
								<Show when={others().length > 0}>
									<MenuSeparator />
									<MenuGroup>
										<MenuGroupLabel>Move to</MenuGroupLabel>
										<For each={others()}>
											{(column) => (
												<MenuItem
													value={column}
													label={columnTitles[column]!}
												/>
											)}
										</For>
									</MenuGroup>
								</Show>
							</MenuContent>
						</Menu>
					</span>
				</>
			),
		},
		'div',
	)
}

function BoardColumn(props: {
	board: Board
	state: BoardState
	id: string
	index: () => number
	scope: () => HTMLElement | undefined
}) {
	const title = () => columnTitles[props.id]!
	const draft = () => props.state.cardDraft
	// A card from another column is over this one: the selected tint.
	const over = () => {
		const current = draft()
		return (
			!!current &&
			current.from !== props.id &&
			!!props.state.lists[props.id]?.includes(current.key)
		)
	}
	const dragging = () =>
		!!props.state.columnDraft?.pointer &&
		props.state.columnDraft.key === props.id
	const count = () => props.state.columns.length
	const move = (to: number) => {
		if (!props.board.api.columns.move(props.id, to)) return
		afterRender(() => {
			const column = props
				.scope()
				?.querySelector<HTMLElement>(`[data-flip="${props.id}"]`)
			if (!column) return
			flashMoved(column)
			keepFocusOn(column.querySelector<HTMLElement>('[aria-haspopup="menu"]'))
		})
	}
	return usePart(
		props.board,
		'column',
		() => ({ value: props.id }),
		{
			get class() {
				return dropTarget({ state: over() ? 'over' : 'idle' }, s.column).class
			},
			children: (
				<div {...dragSource({ dragging: dragging() }, s.columnInner)}>
					{usePart(
						props.board,
						'header',
						() => ({ value: props.id }),
						{
							...stylex.attrs(s.header),
							children: (
								<>
									<span>{title()}</span>
									<Menu
										onAction={(value) =>
											move(props.index() + (value === 'left' ? -1 : 1))
										}
									>
										<MenuTrigger
											render={(trigger) => (
												<button
													{...trigger}
													type="button"
													aria-label={`${title()} actions`}
													{...ghost()}
												>
													<IconMoreHorizontal {...icon()} aria-hidden="true" />
												</button>
											)}
										/>
										<MenuContent align="end" aria-label={`${title()} actions`}>
											<MenuItem
												value="left"
												label="Move left"
												disabled={props.index() === 0}
											/>
											<MenuItem
												value="right"
												label="Move right"
												disabled={props.index() === count() - 1}
											/>
										</MenuContent>
									</Menu>
								</>
							),
						},
						'div',
					)}
					<ScrollArea>
						<ScrollAreaViewport styles={s.columnScroll}>
							<ScrollAreaContent>
								{usePart(
									props.board,
									'cards',
									() => ({ value: props.id }),
									{
										...stylex.attrs(s.cards),
										children: (
											<For each={props.state.lists[props.id] ?? []}>
												{(card) => (
													<BoardCard
														board={props.board}
														state={props.state}
														id={card}
														column={props.id}
														scope={props.scope}
													/>
												)}
											</For>
										),
									},
									'div',
								)}
							</ScrollAreaContent>
						</ScrollAreaViewport>
						<ScrollAreaScrollbar />
					</ScrollArea>
				</div>
			),
		},
		'section',
	)
}

/** The board: cards drag within and between columns, columns by their header. */
export function DragAndDropBoard() {
	let root: HTMLElement | undefined
	const flash = (key: string) =>
		afterRender(() => {
			const element = root?.querySelector<HTMLElement>(`[data-flip="${key}"]`)
			if (element) flashMoved(element)
		})
	const handle = usePrimitive(board, () => ({
		onCardMoved: flash,
		onColumnMoved: flash,
	}))
	return (
		<ScrollArea styles={s.scroller}>
			<ScrollAreaViewport>
				<ScrollAreaContent>
					{usePart(
						handle,
						'root',
						undefined,
						{
							ref: (el: HTMLElement) => (root = el),
							...stylex.attrs(s.board),
							children: (state: BoardState) => {
								createFlip(
									() => root,
									() => JSON.stringify([state.columns, state.lists]),
								)
								return (
									<For each={state.columns}>
										{(column, index) => (
											<BoardColumn
												board={handle}
												state={state}
												id={column}
												index={index}
												scope={() => root}
											/>
										)}
									</For>
								)
							},
						},
						'div',
					)}
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar orientation="horizontal" />
		</ScrollArea>
	)
}
