import type { JSX } from '@solidjs/web'

import * as stylex from '@stylexjs/stylex'
import {
	createEffect,
	createMemo,
	createSignal,
	For,
	onCleanup,
	Show,
	untrack,
} from 'solid-js'

import { compactActionStyles as s } from '../../shared/compact-actions'
import { actionItemSpring } from '../../shared/compact-layout.motion'
import { compactMotion, compactPress } from '../../shared/compact-motion'
export type ExpandableActionBarSize = 'sm' | 'md'

export type ExpandableActionBarItem = {
	id: string
	label: JSX.Element
	icon: JSX.Element
	onClick?: () => void
	disabled?: boolean
	active?: boolean
	badge?: JSX.Element
	shortcut?: JSX.Element
}

export type ExpandableActionBarClassNames = {
	root?: string
	track?: string
	item?: string
	activeItem?: string
	icon?: string
	label?: string
	badge?: string
	shortcut?: string
}

export type ExpandableActionBarProps = {
	items: ExpandableActionBarItem[]
	expanded?: boolean
	defaultExpanded?: boolean
	onExpandedChange?: (expanded: boolean) => void
	activeId?: string
	onAction?: (item: ExpandableActionBarItem) => void
	size?: ExpandableActionBarSize
	/**
	 * Expand when a pointer that hovers rests on the bar. Default true. It also
	 * governs the touch equivalent: with no hover to reveal the labels, the first
	 * tap expands the bar and runs no action, and the second one acts. Set false
	 * to make every tap and click act immediately.
	 */
	expandOnHover?: boolean
	expandOnFocus?: boolean
	collapseDelay?: number
	class?: string
	classNames?: ExpandableActionBarClassNames
	renderItem?: (
		item: ExpandableActionBarItem,
		state: { expanded: boolean; active: boolean },
	) => JSX.Element
}

import { motion } from '@celados/glaze/motion'

import {
	attachExpandableLabels,
	attachCompactHighlight,
} from '../../shared/compact-layout.motion'
import {
	createHoverGesture,
	createTapGesture,
	attachCompactDismiss,
} from './compact-gestures.motion'

export function ExpandableActionBar(props: ExpandableActionBarProps) {
	const [internal, setInternal] = createSignal(
		untrack(() => props.defaultExpanded ?? false),
	)
	const expanded = () => props.expanded ?? internal()
	const [hovered, setHovered] = createSignal<string | null>(null)
	const [tapExpanded, setTapExpanded] = createSignal(false)
	const hover = createHoverGesture(),
		tap = createTapGesture<boolean>()
	let timer: ReturnType<typeof setTimeout> | undefined,
		track: HTMLDivElement | undefined
	const clear = () => {
		clearTimeout(timer)
		timer = undefined
	}
	const setExpanded = (next: boolean) => {
		if (props.expanded === undefined) setInternal(next)
		props.onExpandedChange?.(next)
	}
	const open = () => {
		clear()
		setExpanded(true)
	}
	const close = () => {
		clear()
		timer = setTimeout(() => {
			setExpanded(false)
			setHovered(null)
			setTapExpanded(false)
		}, props.collapseDelay ?? 90)
	}
	onCleanup(clear)
	createEffect(expanded, (value, previous) => {
		if (previous && !value) setTapExpanded(false)
	})
	createEffect(
		() => tapExpanded() && expanded(),
		(enabled) => {
			if (enabled && track) return attachCompactDismiss(track, close, true)
		},
	)
	const activeId = () =>
		props.activeId ?? props.items.find((item) => item.active)?.id
	const highlight = () => hovered() ?? activeId()
	const small = createMemo(() => props.size === 'sm')
	const labels = compactMotion(expanded, attachExpandableLabels)
	const highlightRef = motion<HTMLDivElement>(attachCompactHighlight)
	return (
		<div
			class={[stylex.attrs(s.root).class, props.classNames?.root, props.class]}
			onPointerEnter={(event) => {
				if (hover.enter(event) && (props.expandOnHover ?? true)) open()
			}}
			onPointerLeave={(event) => {
				if (!hover.leave(event)) return
				setHovered(null)
				if (props.expandOnHover ?? true) close()
			}}
			onFocus={() => {
				if (props.expandOnFocus ?? true) open()
			}}
			onBlur={(event) => {
				if (
					!event.currentTarget.contains(event.relatedTarget as Node) &&
					(props.expandOnFocus ?? true)
				)
					close()
			}}
		>
			<div
				ref={(element) => {
					track = element
					labels(element)
					highlightRef(element)
				}}
				data-expanded={expanded() ? 'true' : 'false'}
				class={[
					stylex.attrs(s.track, small() && s.smallTrack).class,
					props.classNames?.track,
				]}
			>
				<span data-compact-highlight {...stylex.attrs(s.highlight)} />
				<For each={props.items} keyed={(item) => item.id}>
					{(item) => (
						<ActionBarButton
							item={item()}
							expanded={expanded()}
							small={small()}
							active={Boolean(item().active || props.activeId === item().id)}
							highlighted={highlight() === item().id}
							classNames={props.classNames}
							renderItem={props.renderItem}
							onPointerEnter={(event) => {
								if (hover.enter(event)) {
									clear()
									setHovered(item().id)
								}
							}}
							onPointerDown={(event) => tap.start(event, expanded())}
							onDrop={tap.drop}
							onActivate={() => {
								const gesture = tap.take()
								if (
									gesture &&
									gesture.pointerType !== 'mouse' &&
									!gesture.state &&
									!tapExpanded() &&
									(props.expandOnHover ?? true)
								) {
									setTapExpanded(true)
									open()
									setHovered(item().id)
									return
								}
								item().onClick?.()
								props.onAction?.(item())
							}}
						/>
					)}
				</For>
			</div>
		</div>
	)
}
function ActionBarButton(props: {
	item: ExpandableActionBarItem
	expanded: boolean
	small: boolean
	active: boolean
	highlighted: boolean
	classNames?: ExpandableActionBarClassNames
	renderItem?: ExpandableActionBarProps['renderItem']
	onPointerEnter: (event: PointerEvent) => void
	onPointerDown: (event: PointerEvent) => void
	onDrop: () => void
	onActivate: () => void
}) {
	const attach = compactPress(0.96, 1, actionItemSpring)
	return (
		<button
			ref={attach}
			type="button"
			disabled={props.item.disabled}
			title={
				typeof props.item.label === 'string' ? props.item.label : undefined
			}
			aria-label={
				typeof props.item.label === 'string' ? props.item.label : undefined
			}
			data-active={props.active ? 'true' : 'false'}
			data-highlight={props.highlighted ? 'true' : 'false'}
			onPointerEnter={(event) => props.onPointerEnter?.(event)}
			onPointerDown={(event) => props.onPointerDown?.(event)}
			onPointerCancel={() => props.onDrop?.()}
			onKeyDown={() => props.onDrop?.()}
			onClick={(event) => {
				event.currentTarget.blur()
				if (!props.item.disabled) props.onActivate()
			}}
			class={[
				stylex.attrs(
					s.item,
					props.small && s.smallItem,
					props.highlighted && s.active,
				).class,
				props.classNames?.item,
				props.active && props.classNames?.activeItem,
			]}
		>
			<Show
				when={props.renderItem}
				fallback={
					<>
						<span
							class={[
								stylex.attrs(s.icon, props.small && s.smallIcon).class,
								props.classNames?.icon,
							]}
						>
							{props.item.icon}
						</span>
						<span
							data-expand-label
							aria-hidden={!props.expanded ? 'true' : undefined}
							class={[stylex.attrs(s.label).class, props.classNames?.label]}
						>
							<span {...stylex.attrs(s.labelInner)}>{props.item.label}</span>
						</span>
						<Show when={props.item.shortcut}>
							<span
								data-expand-label
								data-expand-shortcut
								data-expand-gap="4"
								aria-hidden={!props.expanded ? 'true' : undefined}
								class={[
									stylex.attrs(s.shortcut).class,
									props.classNames?.shortcut,
								]}
							>
								<span {...stylex.attrs(s.labelInner)}>
									{props.item.shortcut}
								</span>
							</span>
						</Show>
						<Show when={props.item.badge}>
							<span
								class={[
									stylex.attrs(s.badge, !props.expanded && s.badgeClosed).class,
									props.classNames?.badge,
								]}
							>
								{props.item.badge}
							</span>
						</Show>
					</>
				}
			>
				{props.renderItem?.(props.item, {
					expanded: props.expanded,
					active: props.active,
				})}
			</Show>
		</button>
	)
}
export function createExpandableActionBar(
	items: () => ExpandableActionBarItem[],
) {
	const [expanded, setExpanded] = createSignal(false)
	const [activeId, setActiveId] = createSignal(untrack(() => items()[0]?.id))
	const activeItem = createMemo(() =>
		items().find((item) => item.id === activeId()),
	)
	return { expanded, setExpanded, activeId, setActiveId, activeItem }
}
