import type { JSX } from '@solidjs/web'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import { For, createMemo, createSignal, untrack } from 'solid-js'

import { attachBounceToc } from './motion'
import { bounceTocStyles as s } from './styles'
export interface BounceTocItem {
	id: string
	label: JSX.Element
	href?: string
	icon?: JSX.Element
	disabled?: boolean
	target?: '_blank' | '_self' | '_parent' | '_top'
	rel?: string
}
export interface BounceTocProps {
	items: BounceTocItem[]
	value?: string
	defaultValue?: string
	onValueChange?: (value: string) => void
	ariaLabel?: string
	class?: string
	listClass?: string
	itemClass?: string
	/**
	 * Item overrides merged by StyleX. Prefer this to `itemClass` for any
	 * property the item recipe sets: class order cannot resolve conflicts.
	 */
	itemStyles?: stylex.StyleXStyles
	indicatorClass?: string
}
export function BounceToc(props: BounceTocProps) {
	const [internal, setInternal] = createSignal(
		untrack(() => props.defaultValue ?? props.items[0]?.id ?? ''),
	)
	const selected = createMemo(() => {
		const requested = props.value ?? internal()
		return props.items.some((item) => item.id === requested)
			? requested
			: (props.items[0]?.id ?? '')
	})
	const select = (item: BounceTocItem) => {
		if (item.disabled) return
		if (props.value === undefined) setInternal(item.id)
		props.onValueChange?.(item.id)
	}
	return (
		<nav
			aria-label={props.ariaLabel ?? 'Table of contents'}
			class={[stylex.attrs(s.root).class, props.class]}
		>
			<ul
				ref={motion(attachBounceToc)}
				class={[stylex.attrs(s.list).class, props.listClass]}
			>
				{props.items.length > 0 && (
					<li
						aria-hidden="true"
						role="presentation"
						{...stylex.attrs(s.indicatorSlot)}
					>
						<span
							data-bounce-indicator
							class={[stylex.attrs(s.indicator).class, props.indicatorClass]}
						/>
					</li>
				)}
				<For each={props.items}>
					{(item) => {
						const active = createMemo(() => selected() === item.id),
							disabled = createMemo(() => !!item.disabled)
						const cls = () => [
							stylex.attrs(
								s.control,
								active() && s.active,
								disabled() && s.disabled,
								props.itemStyles,
							).class,
							props.itemClass,
						]
						const content = () => (
							<>
								{item.icon && (
									<span aria-hidden="true" {...stylex.attrs(s.icon)}>
										{item.icon}
									</span>
								)}
								<span>{item.label}</span>
							</>
						)
						return (
							<li {...stylex.attrs(s.item)}>
								{item.href ? (
									<a
										href={item.href}
										target={item.target}
										rel={
											item.rel ??
											(item.target === '_blank'
												? 'noreferrer noopener'
												: undefined)
										}
										aria-current={active() ? 'page' : undefined}
										aria-disabled={item.disabled ? 'true' : undefined}
										data-active={active() || undefined}
										tabindex={item.disabled ? -1 : undefined}
										onClick={(event) => {
											if (item.disabled) event.preventDefault()
											else select(item)
										}}
										class={cls()}
									>
										{content()}
									</a>
								) : (
									<button
										type="button"
										disabled={item.disabled}
										aria-current={active() ? 'page' : undefined}
										data-active={active() || undefined}
										onClick={() => select(item)}
										class={cls()}
									>
										{content()}
									</button>
								)}
							</li>
						)
					}}
				</For>
			</ul>
		</nav>
	)
}
