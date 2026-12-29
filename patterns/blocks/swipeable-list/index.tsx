import type { JSX } from '@solidjs/web'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import { createMemo, createSignal, For, Show, untrack } from 'solid-js'

import type { SwipeSide } from './utils'

import { attachSwipeableRow } from './motion'
import { swipeableStyles as s } from './styles'
export type { SwipeSide }
export type SwipeableListValue = { id: string; side: SwipeSide }
export type SwipeActionTone =
	| 'neutral'
	| 'primary'
	| 'success'
	| 'warning'
	| 'danger'
// Repeated action rails need a fresh Solid owner for each icon/label instance.
export type SwipeAction = {
	id: string
	label: string | (() => JSX.Element)
	icon: () => JSX.Element
	tone?: SwipeActionTone
	disabled?: boolean
	onClick?: (item: SwipeableListItem) => void
}
export type SwipeableListItem = {
	id: string
	title?: JSX.Element
	description?: JSX.Element
	meta?: JSX.Element
	leading?: JSX.Element
	content?: JSX.Element
	leftActions?: SwipeAction[]
	rightActions?: SwipeAction[]
	disabled?: boolean
}
export type SwipeableListClassNames = Partial<
	Record<
		| 'root'
		| 'item'
		| 'rail'
		| 'action'
		| 'surface'
		| 'leading'
		| 'content'
		| 'title'
		| 'description'
		| 'meta',
		string
	>
>
export type SwipeableListProps = {
	items: SwipeableListItem[]
	value?: SwipeableListValue | null
	defaultValue?: SwipeableListValue | null
	onValueChange?: (value: SwipeableListValue | null) => void
	onAction?: (payload: {
		item: SwipeableListItem
		action: SwipeAction
		side: SwipeSide
	}) => void
	actionWidth?: number
	revealThreshold?: number
	closeOnAction?: boolean
	class?: string
	classNames?: SwipeableListClassNames
	renderItem?: (item: SwipeableListItem) => JSX.Element
}
export function SwipeableList(props: SwipeableListProps) {
	const [internal, setInternal] = createSignal(
			untrack(() => props.defaultValue ?? null),
		),
		value = () => (props.value === undefined ? internal() : props.value)
	const setValue = (next: SwipeableListValue | null) => {
		if (props.value === undefined) setInternal(next)
		props.onValueChange?.(next)
	}
	const ids = createMemo(() => props.items.map((item) => item.id)),
		attrs = () => stylex.props(s.root)
	return (
		<div
			{...attrs()}
			class={[attrs().class, props.class, props.classNames?.root]}
		>
			<For each={ids()}>
				{(id) => {
					const initial = untrack(() =>
						props.items.find((item) => item.id === id)!,
					)
					return (
						<SwipeableRow
							item={props.items.find((item) => item.id === id) ?? initial}
							actionWidth={props.actionWidth ?? 56}
							revealThreshold={props.revealThreshold ?? 34}
							openValue={value()}
							setOpenValue={setValue}
							closeOnAction={props.closeOnAction ?? true}
							onAction={props.onAction}
							classNames={props.classNames}
							renderItem={props.renderItem}
						/>
					)
				}}
			</For>
		</div>
	)
}
function SwipeSlot(props: { render: () => JSX.Element }) {
	const renderers = createMemo(() => [props.render])
	return <For each={renderers()}>{(renderer) => untrack(renderer)}</For>
}
function SwipeActionButton(props: {
	action: SwipeAction
	actionWidth: number
	side: SwipeSide
	focusable: boolean
	onAction: (action: SwipeAction, side: SwipeSide) => void
	class?: string
}) {
	const [hover, setHover] = createSignal(false),
		[pressed, setPressed] = createSignal(false),
		tone = () => props.action.tone ?? 'neutral',
		neutralHover = () => hover() && tone() === 'neutral',
		attrs = () =>
			stylex.props(
				s.action,
				s.actionWidth(props.actionWidth),
				props.action.disabled && s.disabledAction,
			)
	return (
		<button
			type="button"
			disabled={props.action.disabled}
			tabindex={props.focusable ? 0 : -1}
			aria-label={
				typeof props.action.label === 'string' ? props.action.label : undefined
			}
			onClick={() => props.onAction(props.action, props.side)}
			onPointerEnter={(event) => {
				if (event.pointerType !== 'touch') setHover(true)
			}}
			onPointerLeave={() => {
				setHover(false)
				setPressed(false)
			}}
			onPointerDown={() => setPressed(true)}
			onPointerUp={() => setPressed(false)}
			onPointerCancel={() => setPressed(false)}
			{...attrs()}
			class={[attrs().class, props.class]}
		>
			<span
				{...stylex.props(
					s.actionIcon,
					s[tone()],
					hover() && s.actionHover,
					neutralHover() && s.primary,
					pressed() && s.actionPressed,
				)}
			>
				<SwipeSlot render={props.action.icon} />
			</span>
			<span {...stylex.props(s.srOnly)}>
				<Show
					when={
						typeof props.action.label === 'function'
							? props.action.label
							: undefined
					}
					fallback={
						typeof props.action.label === 'string'
							? props.action.label
							: undefined
					}
				>
					{(render) => <SwipeSlot render={render()} />}
				</Show>
			</span>
		</button>
	)
}
function SwipeActions(props: {
	actions: SwipeAction[]
	width: number
	side: SwipeSide
	open: boolean
	onAction: (action: SwipeAction, side: SwipeSide) => void
	class?: string
}) {
	const ids = createMemo(() => props.actions.map((action) => action.id))
	return (
		<For each={ids()}>
			{(id) => {
				const initial = untrack(() =>
					props.actions.find((action) => action.id === id)!,
				)
				return (
					<SwipeActionButton
						action={props.actions.find((action) => action.id === id) ?? initial}
						actionWidth={props.width}
						side={props.side}
						focusable={props.open}
						onAction={props.onAction}
						class={props.class}
					/>
				)
			}}
		</For>
	)
}
function SwipeableRow(props: {
	item: SwipeableListItem
	actionWidth: number
	revealThreshold: number
	openValue: SwipeableListValue | null
	setOpenValue: (value: SwipeableListValue | null) => void
	closeOnAction: boolean
	onAction?: SwipeableListProps['onAction']
	classNames?: SwipeableListClassNames
	renderItem?: SwipeableListProps['renderItem']
}) {
	const side = () =>
			props.openValue?.id === props.item.id ? props.openValue.side : null,
		left = () => props.item.leftActions ?? [],
		right = () => props.item.rightActions ?? []
	// A stable row view lets custom inputs keep their owner across immutable item updates.
	const view: SwipeableListItem = {
		get id() {
			return props.item.id
		},
		get title() {
			return props.item.title
		},
		get description() {
			return props.item.description
		},
		get meta() {
			return props.item.meta
		},
		get leading() {
			return props.item.leading
		},
		get content() {
			return props.item.content
		},
		get leftActions() {
			return props.item.leftActions
		},
		get rightActions() {
			return props.item.rightActions
		},
		get disabled() {
			return props.item.disabled
		},
	}
	const renderers = createMemo(() =>
		props.renderItem ? [props.renderItem] : [],
	)
	const reveal = (next: SwipeSide | null) =>
		props.setOpenValue(next ? { id: props.item.id, side: next } : null)
	const attach = motion((root: HTMLElement) =>
		attachSwipeableRow(root, {
			onReveal: reveal,
			readSide: () => untrack(side),
			onStart: () => {
				if (props.openValue && props.openValue.id !== props.item.id)
					props.setOpenValue(null)
			},
		}),
	)
	const action = (entry: SwipeAction, edge: SwipeSide) => {
		if (entry.disabled) return
		entry.onClick?.(props.item)
		props.onAction?.({ item: props.item, action: entry, side: edge })
		if (props.closeOnAction) reveal(null)
	}
	const attrs = (part: keyof SwipeableListClassNames) => {
		const base = stylex.props(s[part])
		return { ...base, class: [base.class, props.classNames?.[part]] }
	}
	const itemAttrs = () =>
		stylex.props(s.item, props.item.disabled && s.disabledItem)
	return (
		<div
			ref={attach}
			data-swipe-row={props.item.id}
			data-open-side={side() ?? ''}
			data-left-width={left().length * props.actionWidth}
			data-right-width={right().length * props.actionWidth}
			data-threshold={props.revealThreshold}
			data-disabled={props.item.disabled ? 'true' : 'false'}
			{...itemAttrs()}
			class={[itemAttrs().class, props.classNames?.item]}
		>
			<div
				aria-hidden={side() ? 'false' : 'true'}
				inert={!side()}
				{...attrs('rail')}
			>
				<div
					inert={side() !== 'left'}
					aria-hidden={side() === 'left' ? 'false' : 'true'}
					{...stylex.props(s.leftRail)}
				>
					<SwipeActions
						actions={left()}
						width={props.actionWidth}
						side="left"
						open={side() === 'left'}
						onAction={action}
						class={props.classNames?.action}
					/>
				</div>
				<div
					inert={side() !== 'right'}
					aria-hidden={side() === 'right' ? 'false' : 'true'}
					{...stylex.props(s.rightRail)}
				>
					<SwipeActions
						actions={right()}
						width={props.actionWidth}
						side="right"
						open={side() === 'right'}
						onAction={action}
						class={props.classNames?.action}
					/>
				</div>
			</div>
			{/* Keyboard users reveal the same action rails; nested consumer controls retain their own keys. */}
			<div
				data-swipe-surface
				tabindex={props.item.disabled ? -1 : 0}
				aria-label={
					typeof props.item.title === 'string'
						? `${props.item.title}; use arrow keys to reveal actions`
						: undefined
				}
				{...attrs('surface')}
			>
				<Show
					when={props.renderItem || props.item.content}
					fallback={
						<div {...stylex.props(s.defaultContent)}>
							<Show when={props.item.leading}>
								<div {...attrs('leading')}>{props.item.leading}</div>
							</Show>
							<div {...attrs('content')}>
								<Show when={props.item.title}>
									<div {...attrs('title')}>{props.item.title}</div>
								</Show>
								<Show when={props.item.description}>
									<div {...attrs('description')}>{props.item.description}</div>
								</Show>
							</div>
							<Show when={props.item.meta}>
								<div {...attrs('meta')}>{props.item.meta}</div>
							</Show>
						</div>
					}
				>
					<Show when={props.renderItem} fallback={props.item.content}>
						<For each={renderers()}>
							{(renderer) => untrack(() => renderer(view))}
						</For>
					</Show>
				</Show>
			</div>
		</div>
	)
}
