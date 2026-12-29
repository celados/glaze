import type { JSX } from '@solidjs/web'

import { IconArrowUpRight, IconBellOff } from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'
import {
	createEffect,
	createMemo,
	createSignal,
	For,
	Show,
	untrack,
} from 'solid-js'

import { ActionSwapRollText } from '../../effects/action-swap-roll'
import { compactMotion } from '../../shared/compact-motion'
import {
	createHoverGesture,
	createTapGesture,
	attachCompactDismiss,
} from '../../shared/gestures'
import { attachNotificationStack } from './motion'
import { notificationStackStyles as s } from './styles'
export type NotificationStackItem = {
	id: string
	title: JSX.Element
	description?: JSX.Element
	trailing?: JSX.Element
}

export type NotificationStackClassNames = {
	stack?: string
	card?: string
	content?: string
	title?: string
	description?: string
	trailing?: string
	footer?: string
	count?: string
}

export type NotificationStackProps = {
	items: NotificationStackItem[]
	expanded?: boolean
	defaultExpanded?: boolean
	onExpandedChange?: (expanded: boolean) => void
	onViewAll?: () => void
	maxVisible?: number
	collapsedLabel?: string
	expandedLabel?: string
	emptyLabel?: string
	class?: string
	classNames?: NotificationStackClassNames
}

export function NotificationStack(props: NotificationStackProps) {
	const [internal, setInternal] = createSignal(
			untrack(() => props.defaultExpanded ?? false),
		),
		[tapExpanded, setTapExpanded] = createSignal(false)
	const expanded = () => props.expanded ?? internal()
	const setExpanded = (next: boolean) => {
		if (props.expanded === undefined) setInternal(next)
		props.onExpandedChange?.(next)
	}
	const collapse = () => {
		setTapExpanded(false)
		setExpanded(false)
	}
	const hover = createHoverGesture(),
		tap = createTapGesture<boolean>()
	let hasFocus = false,
		root: HTMLButtonElement | undefined
	const attach = compactMotion(expanded, attachNotificationStack)
	createEffect(
		() => tapExpanded() && expanded(),
		(enabled) => {
			if (enabled && root) return attachCompactDismiss(root, collapse, true)
		},
	)
	// Read `items` once: an inline array builds its items' JSX on every read.
	const items = createMemo(() => props.items)
	const visible = () => items().slice(0, Math.max(1, props.maxVisible ?? 3))
	return (
		<Show
			when={items().length}
			fallback={
				<div class={[stylex.props(s.empty).class, props.class]}>
					<IconBellOff size={16} />
					{props.emptyLabel ?? 'All caught up'}
				</div>
			}
		>
			<button
				ref={(element) => {
					root = element
					attach(element)
				}}
				type="button"
				aria-expanded={expanded() ? 'true' : 'false'}
				aria-label={
					expanded()
						? `${items().length} notifications. ${props.expandedLabel ?? 'View all'}.`
						: `${items().length} notifications. Expand notifications.`
				}
				class={[stylex.props(s.root).class, props.class]}
				onPointerEnter={(event) => {
					if (hover.enter(event)) setExpanded(true)
				}}
				onPointerLeave={(event) => {
					if (hover.leave(event) && !hasFocus) collapse()
				}}
				onPointerDown={(event) => tap.start(event, expanded())}
				onPointerCancel={tap.drop}
				onFocus={() => {
					hasFocus = true
					setExpanded(true)
				}}
				onBlur={(event) => {
					if (!event.currentTarget.contains(event.relatedTarget as Node)) {
						hasFocus = false
						collapse()
					}
				}}
				onKeyDown={(event) => {
					tap.drop()
					if (event.key === 'Escape') {
						event.preventDefault()
						collapse()
					}
				}}
				onClick={() => {
					const gesture = tap.take()
					const wasExpanded = gesture ? gesture.state : expanded()
					if (!wasExpanded) {
						setExpanded(true)
						if (gesture && gesture.pointerType !== 'mouse') setTapExpanded(true)
					} else if (props.onViewAll) props.onViewAll()
					else collapse()
				}}
			>
				<span
					aria-hidden="true"
					data-stack-placeholder
					{...stylex.props(s.placeholder)}
				/>
				<span {...stylex.props(s.layer)}>
					<span
						data-stack-background
						aria-hidden="true"
						{...stylex.props(s.background)}
					/>
					<span
						class={[
							stylex.props(s.stack, expanded() ? null : s.collapsedStack).class,
							props.classNames?.stack,
						]}
					>
						<For each={visible()} keyed={(item) => item.id}>
							{(item, index) => (
								<span
									data-stack-card
									class={[stylex.props(s.card).class, props.classNames?.card]}
									style={{
										'z-index': visible().length - index(),
										'grid-row': expanded() ? index() + 1 : 1,
									}}
								>
									<NotificationContent
										item={item()}
										classNames={props.classNames}
										hidden={index() !== 0 && !expanded()}
									/>
								</span>
							)}
						</For>
					</span>
					<span
						data-stack-footer
						class={[stylex.props(s.footer).class, props.classNames?.footer]}
					>
						<span
							class={[stylex.props(s.count).class, props.classNames?.count]}
						>
							{items().length}
						</span>
						<span {...stylex.props(s.label)}>
							<ActionSwapRollText value={expanded() ? 'expanded' : 'collapsed'}>
								<Show
									when={expanded()}
									fallback={props.collapsedLabel ?? 'Notifications'}
								>
									<span {...stylex.props(s.viewAll)}>
										{props.expandedLabel ?? 'View all'}
										<IconArrowUpRight size={16} />
									</span>
								</Show>
							</ActionSwapRollText>
						</span>
					</span>
				</span>
			</button>
		</Show>
	)
}
function NotificationContent(props: {
	item: NotificationStackItem
	classNames?: NotificationStackClassNames
	hidden?: boolean
}) {
	return (
		<span
			class={[
				stylex.props(s.content, props.hidden && s.invisible).class,
				props.classNames?.content,
			]}
		>
			<span {...stylex.props(s.heading)}>
				<span class={[stylex.props(s.title).class, props.classNames?.title]}>
					{props.item.title}
				</span>
				<Show when={props.item.trailing}>
					<span
						class={[stylex.props(s.trailing).class, props.classNames?.trailing]}
					>
						{props.item.trailing}
					</span>
				</Show>
			</span>
			<Show when={props.item.description}>
				<span
					class={[
						stylex.props(s.description).class,
						props.classNames?.description,
					]}
				>
					{props.item.description}
				</span>
			</Show>
		</span>
	)
}
