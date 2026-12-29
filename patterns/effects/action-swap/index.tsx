import type { JSX } from '@solidjs/web'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import {
	createEffect,
	createMemo,
	createSignal,
	omit,
	Show,
	untrack,
} from 'solid-js'

import { buttonStyles as b } from '../../shared/beui-button'
import { attachButtonMotion } from '../../shared/button.motion'
import { createReducedMotion } from '../../shared/media-query'
import { attachTextCascade } from '../../shared/text-animation.motion'
import { attachActionSwap, type ActionSwapAnimation } from './motion'
import { actionSwapStyles as s } from './styles'

const variants = {
	primary: b.primary,
	secondary: b.secondary,
	outline: b.outline,
	ghost: b.ghost,
}
const sizes = { sm: b.sm, md: b.md, lg: b.lg, icon: b.icon }

export type { ActionSwapAnimation } from './motion'
export type ActionSwapItem = {
	id: string
	label: JSX.Element
	/**
	 * Renders the item's icon when the item is shown. A function, not an
	 * element: an element in the item list is created for every item at once,
	 * and the hidden ones have no server nodes to hydrate.
	 */
	icon?: () => JSX.Element
	ariaLabel?: string
}
export type ActionSwapButtonVariant =
	| 'primary'
	| 'secondary'
	| 'outline'
	| 'ghost'
export type ActionSwapButtonSize = 'sm' | 'md' | 'lg' | 'icon'
export type ActionSwapTextProps = {
	value: string
	children: JSX.Element
	animation?: ActionSwapAnimation
	class?: string
}
export type ActionSwapIconProps = ActionSwapTextProps
export type ActionSwapButtonProps = Omit<
	JSX.ButtonHTMLAttributes<HTMLButtonElement>,
	'children' | 'onChange' | 'value'
> & {
	items: ActionSwapItem[]
	value?: string
	defaultValue?: string
	onValueChange?: (value: string, item: ActionSwapItem) => void
	variant?: ActionSwapButtonVariant
	size?: ActionSwapButtonSize
	animation?: ActionSwapAnimation
	iconOnly?: boolean
	cycle?: boolean
}
function CascadeText(props: ActionSwapTextProps) {
	let controller: ReturnType<typeof attachTextCascade> | undefined
	let previousValue = untrack(() => props.value)
	const text = createMemo(() => String(props.children))
	createEffect(
		() => ({ text: text(), value: props.value }),
		(next) => {
			controller?.update(next.text, previousValue !== next.value)
			previousValue = next.value
		},
	)
	const attach = motion<HTMLElement>((root) => {
		controller = attachTextCascade(root, untrack(text))
		return () => {
			controller?.dispose()
			controller = undefined
		}
	})
	return <span ref={attach} class={[stylex.attrs(s.text).class, props.class]} />
}
function CoreText(props: ActionSwapTextProps) {
	const attach = motion<HTMLElement>((root) => attachActionSwap(root))
	return (
		<span
			ref={attach}
			data-action-key={props.value}
			data-action-animation={props.animation ?? 'blur'}
			class={[stylex.attrs(s.text).class, props.class]}
		>
			<span
				data-action-measure
				aria-hidden="true"
				{...stylex.attrs(s.measure)}
			/>
			<span data-action-current {...stylex.attrs(s.textLayer)}>
				{props.children}
			</span>
		</span>
	)
}
export function ActionSwapText(props: ActionSwapTextProps) {
	const reduced = createReducedMotion()
	const cascade = createMemo(
		() =>
			props.animation === 'cascade' &&
			typeof props.children === 'string' &&
			!reduced(),
	)
	return (
		<Show when={cascade()} fallback={<CoreText {...props} />}>
			<CascadeText {...props} />
		</Show>
	)
}
export function ActionSwapIcon(props: ActionSwapIconProps) {
	const attach = motion<HTMLElement>((root) => attachActionSwap(root, true))
	return (
		<span
			ref={attach}
			data-action-key={props.value}
			data-action-animation={props.animation ?? 'blur'}
			class={[stylex.attrs(s.icon).class, props.class]}
		>
			<span
				data-action-current
				aria-hidden="true"
				{...stylex.attrs(s.iconLayer)}
			>
				{props.children}
			</span>
		</span>
	)
}
export function ActionSwapButton(props: ActionSwapButtonProps) {
	// Read `items` once per change: an inline array creates its icon JSX anew
	// on every read, and a second copy has no server nodes to hydrate.
	const items = createMemo(() => props.items)
	const [internal, setInternal] = createSignal(
		untrack(() => props.defaultValue ?? items()[0]?.id),
	)
	const index = () =>
		Math.max(
			0,
			items().findIndex((item) => item.id === (props.value ?? internal())),
		)
	const active = () => items()[index()] ?? items()[0]
	const size = createMemo(() => props.size ?? 'md')
	const onlyIcon = () => props.iconOnly ?? size() === 'icon'
	const hasIcon = createMemo(() => items().some((item) => Boolean(item.icon)))
	const attach = motion<HTMLElement>((root) =>
		attachButtonMotion(root, {
			pressScale: () => 0.97,
			hoverScale: () => 1,
			ripple: () => false,
		}),
	)
	const rest = omit(
		props,
		'items',
		'value',
		'defaultValue',
		'onValueChange',
		'variant',
		'size',
		'animation',
		'iconOnly',
		'cycle',
		'class',
		'onClick',
		'ref',
	)
	const attrs = () =>
		stylex.attrs(
			b.root,
			variants[props.variant ?? 'secondary'],
			sizes[props.size ?? 'md'],
			s.button,
			size() === 'md' && s.md,
			size() === 'lg' && s.lg,
			size() === 'icon' && s.iconButton,
		)
	return (
		<Show when={Boolean(active())}>
			<button
				ref={(element) => {
					attach(element)
					const refs = Array.isArray(props.ref) ? props.ref : [props.ref]
					for (const ref of refs)
						if (typeof ref === 'function')
							(ref as (node: HTMLButtonElement) => void)(element)
				}}
				type="button"
				aria-label={
					active()?.ariaLabel ??
					(onlyIcon() && typeof active()?.label === 'string'
						? (active()?.label as string)
						: undefined)
				}
				{...rest}
				{...attrs()}
				class={[attrs().class, props.class]}
				onClick={(event) => {
					const handler = props.onClick as
						| ((event: MouseEvent) => void)
						| undefined
					handler?.(event)
					if (
						event.defaultPrevented ||
						props.disabled ||
						props.cycle === false ||
						!items().length
					)
						return
					const next = items()[(index() + 1) % items().length]!
					if (props.value === undefined) setInternal(next.id)
					props.onValueChange?.(next.id, next)
				}}
			>
				<Show when={hasIcon()}>
					<ActionSwapIcon
						value={active()!.id}
						animation={props.animation}
						class={stylex.attrs(s.iconSize).class}
					>
						{active()?.icon?.()}
					</ActionSwapIcon>
				</Show>
				<Show when={!onlyIcon()}>
					<ActionSwapText value={active()!.id} animation={props.animation}>
						{active()?.label}
					</ActionSwapText>
				</Show>
			</button>
		</Show>
	)
}
