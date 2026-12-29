import type { JSX } from '@solidjs/web'

import * as stylex from '@stylexjs/stylex'
import { createMemo, createSignal, For, Show, untrack } from 'solid-js'

import { compactActionStyles as s } from '../../shared/compact-actions'
import { compactMotion, compactPress } from '../../shared/compact-motion'
export type OverflowActionsSize = 'sm' | 'md'

export type OverflowActionItem = {
	id: string
	label: JSX.Element
	icon?: JSX.Element
	onClick?: () => void
	disabled?: boolean
	ariaLabel?: string
}

export type OverflowActionsClassNames = {
	root?: string
	track?: string
	action?: string
	primaryAction?: string
	overflowAction?: string
	toggle?: string
	icon?: string
	label?: string
}

export type OverflowActionsProps = {
	primaryActions: OverflowActionItem[]
	overflowActions: OverflowActionItem[]
	expanded?: boolean
	defaultExpanded?: boolean
	onExpandedChange?: (expanded: boolean) => void
	onAction?: (item: OverflowActionItem) => void
	collapseOnAction?: boolean
	size?: OverflowActionsSize
	openLabel?: string
	closeLabel?: string
	class?: string
	classNames?: OverflowActionsClassNames
}

import { IconMoreHorizontal, IconX } from '@celados/glaze/icons'
import { createUniqueId } from 'solid-js'

import {
	attachOverflowGroup,
	overflowSpring,
} from '../../shared/compact-layout.motion'
import { CompactSwap } from './compact-swap'
export function OverflowActions(props: OverflowActionsProps) {
	const id = createUniqueId()
	const [internal, setInternal] = createSignal(
		untrack(() => props.defaultExpanded ?? false),
	)
	const expanded = () => props.expanded ?? internal()
	const setExpanded = (next: boolean) => {
		if (props.expanded === undefined) setInternal(next)
		props.onExpandedChange?.(next)
	}
	const small = createMemo(() => props.size === 'sm')
	const attach = compactMotion(expanded, attachOverflowGroup),
		press = compactPress(0.96, 1.03, overflowSpring)
	const action = (item: OverflowActionItem) => {
		if (item.disabled) return
		item.onClick?.()
		props.onAction?.(item)
		if (props.collapseOnAction) setExpanded(false)
	}
	const label = () =>
		expanded()
			? (props.closeLabel ?? 'Hide extra actions')
			: (props.openLabel ?? 'Show extra actions')
	return (
		<div
			class={[stylex.attrs(s.root).class, props.classNames?.root, props.class]}
		>
			<div
				class={[
					stylex.attrs(s.overflowTrack, small() && s.overflowSmall).class,
					props.classNames?.track,
				]}
			>
				<div {...stylex.attrs(s.group, small() && s.smallGroup)}>
					<For each={props.primaryActions} keyed={(item) => item.id}>
						{(item) => (
							<OverflowAction
								item={item()}
								small={small()}
								onAction={action}
								classNames={props.classNames}
							/>
						)}
					</For>
				</div>
				<div
					ref={attach}
					id={id}
					data-gap={small() ? 4 : 6}
					aria-hidden={expanded() ? undefined : 'true'}
					inert={!expanded()}
					{...stylex.attrs(s.overflowWrapper)}
				>
					<div {...stylex.attrs(s.group, small() && s.smallGroup)}>
						<For each={props.overflowActions} keyed={(item) => item.id}>
							{(item) => (
								<OverflowAction
									item={item()}
									small={small()}
									onAction={action}
									overflow
									classNames={props.classNames}
								/>
							)}
						</For>
					</div>
				</div>
				<button
					ref={press}
					type="button"
					aria-expanded={expanded() ? 'true' : 'false'}
					aria-controls={expanded() ? id : undefined}
					aria-label={label()}
					title={label()}
					onClick={() => setExpanded(!expanded())}
					class={[
						stylex.attrs(s.toggle, small() && s.smallToggle).class,
						props.classNames?.toggle,
					]}
				>
					<CompactSwap kind="blur" value={expanded() ? 'close' : 'open'}>
						<Show
							when={expanded()}
							fallback={<IconMoreHorizontal size={small() ? 14 : 16} />}
						>
							<IconX size={small() ? 14 : 16} />
						</Show>
					</CompactSwap>
				</button>
			</div>
		</div>
	)
}
function OverflowAction(props: {
	item: OverflowActionItem
	small: boolean
	overflow?: boolean
	onAction: (item: OverflowActionItem) => void
	classNames?: OverflowActionsClassNames
}) {
	const press = compactPress(0.97, 1.008, overflowSpring)
	return (
		<button
			ref={press}
			type="button"
			disabled={props.item.disabled}
			aria-label={props.item.ariaLabel}
			title={
				typeof props.item.label === 'string' ? props.item.label : undefined
			}
			onClick={() => props.onAction(props.item)}
			class={[
				stylex.attrs(s.action, props.small && s.smallAction).class,
				props.classNames?.action,
				props.overflow
					? props.classNames?.overflowAction
					: props.classNames?.primaryAction,
			]}
		>
			<Show when={props.item.icon}>
				<span
					class={[
						stylex.attrs(s.icon, props.small && s.smallIcon).class,
						props.classNames?.icon,
					]}
				>
					{props.item.icon}
				</span>
			</Show>
			<span class={[stylex.attrs(s.labelInner).class, props.classNames?.label]}>
				{props.item.label}
			</span>
		</button>
	)
}
