import type { JSX } from '@solidjs/web'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import { createMemo, createSignal, omit, Show, untrack } from 'solid-js'

import { attachExpandableControl } from './motion'
import { expandableStyles as s } from './styles'
type ExpandableStateProps = {
	expanded?: boolean
	defaultExpanded?: boolean
	onExpandedChange?: (expanded: boolean) => void
}
export type ExpandableButtonProps = Omit<
	JSX.ButtonHTMLAttributes<HTMLButtonElement>,
	'children' | 'onClick'
> &
	ExpandableStateProps & {
		icon: JSX.Element
		label: JSX.Element
		onClick?: (event: MouseEvent) => void
	}
export type ExpandableChipProps = ExpandableStateProps & {
	label: JSX.Element
	actionIcon: JSX.Element
	actionLabel: string
	onAction?: () => void
	collapseOnAction?: boolean
	disabled?: boolean
	class?: string
	labelClassName?: string
	actionClassName?: string
}
function expandableState(props: ExpandableStateProps) {
	const [internal, setInternal] = createSignal(
		untrack(() => props.defaultExpanded ?? false),
	)
	const expanded = createMemo(() => props.expanded ?? internal())
	return {
		expanded,
		set: (next: boolean) => {
			if (props.expanded === undefined) setInternal(next)
			props.onExpandedChange?.(next)
		},
	}
}
export function ExpandableButton(props: ExpandableButtonProps) {
	const state = expandableState(props),
		// Mounted while expanded and through the collapse.
		[present, setPresent] = createSignal<boolean>(
			(prev) => state.expanded() || (prev ?? false),
		),
		rest = omit(
			props,
			'icon',
			'label',
			'expanded',
			'defaultExpanded',
			'onExpandedChange',
			'class',
			'ref',
			'onClick',
		)
	const attach = motion<HTMLButtonElement>((element) =>
		attachExpandableControl(element, 'button', () => setPresent(false)),
	)
	return (
		<span {...stylex.attrs(s.wrapper)}>
			<button
				type="button"
				aria-label={typeof props.label === 'string' ? props.label : undefined}
				{...rest}
				ref={[attach, props.ref]}
				aria-expanded={state.expanded() ? 'true' : 'false'}
				data-expanded={state.expanded() ? 'true' : 'false'}
				class={[stylex.attrs(s.button).class, props.class]}
				onClick={(event) => {
					props.onClick?.(event)
					if (!event.defaultPrevented && !props.disabled)
						state.set(!state.expanded())
				}}
			>
				<span aria-hidden="true" {...stylex.attrs(s.icon)}>
					{props.icon}
				</span>
				<Show when={present()}>
					<span
						data-expandable-reveal
						aria-hidden="true"
						{...stylex.attrs(s.reveal)}
					>
						{props.label}
					</span>
				</Show>
			</button>
		</span>
	)
}
export function ExpandableChip(props: ExpandableChipProps) {
	const state = expandableState(props)
	let trigger: HTMLButtonElement | undefined
	const attach = motion<HTMLDivElement>((element) =>
		attachExpandableControl(element, 'chip', () => {}),
	)
	return (
		<span {...stylex.attrs(s.wrapper)}>
			<div
				ref={attach}
				data-expanded={state.expanded() ? 'true' : 'false'}
				class={[stylex.attrs(s.chip).class, props.class]}
			>
				<button
					ref={(element) => {
						trigger = element
					}}
					type="button"
					aria-expanded={state.expanded() ? 'true' : 'false'}
					disabled={props.disabled}
					class={[
						stylex.attrs(s.chipTrigger, state.expanded() && s.chipExpanded)
							.class,
						props.labelClassName,
					]}
					onClick={() => state.set(!state.expanded())}
				>
					{props.label}
				</button>
				<span
					data-expandable-reveal
					aria-hidden={state.expanded() ? 'false' : 'true'}
					{...stylex.attrs(
						s.chipReveal,
						state.expanded() && s.chipRevealExpanded,
					)}
				>
					<button
						data-expandable-action
						type="button"
						aria-label={props.actionLabel}
						disabled={props.disabled || !state.expanded()}
						class={[
							stylex.attrs(s.action, props.disabled && s.disabled).class,
							props.actionClassName,
						]}
						onClick={() => {
							props.onAction?.()
							if (props.collapseOnAction ?? true) {
								state.set(false)
								trigger?.focus()
							}
						}}
					>
						<span aria-hidden="true">{props.actionIcon}</span>
					</button>
				</span>
			</div>
		</span>
	)
}
