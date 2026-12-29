import type { JSX } from '@solidjs/web'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import { omit, For } from 'solid-js'

import { attachExpandingArrowButton } from './motion'
import { expandingArrowStyles as s } from './styles'
export type ExpandingArrowButtonProps =
	JSX.ButtonHTMLAttributes<HTMLButtonElement> & {
		children: JSX.Element
		accentClassName?: string
		labelClassName?: string
	}
function Chevron() {
	return (
		<svg
			viewBox="0 0 20 28"
			fill="none"
			aria-hidden="true"
			{...stylex.attrs(s.chevron)}
		>
			<circle cx="4" cy="4" r="2" fill="currentColor" />
			<circle cx="10" cy="9" r="2" fill="currentColor" />
			<circle cx="16" cy="14" r="2" fill="currentColor" />
			<circle cx="10" cy="19" r="2" fill="currentColor" />
			<circle cx="4" cy="24" r="2" fill="currentColor" />
		</svg>
	)
}
export function ExpandingArrowButton(props: ExpandingArrowButtonProps) {
	const rest = omit(
			props,
			'children',
			'class',
			'ref',
			'accentClassName',
			'labelClassName',
		),
		attach = motion<HTMLButtonElement>(attachExpandingArrowButton)
	return (
		<button
			type="button"
			{...rest}
			ref={[attach, props.ref]}
			class={[stylex.attrs(s.root).class, props.class]}
		>
			<span
				aria-hidden="true"
				data-arrow-accent
				{...stylex.attrs(s.accent)}
				class={[stylex.attrs(s.accent).class, props.accentClassName]}
			>
				<span data-arrow-single {...stylex.attrs(s.single)}>
					<Chevron />
				</span>
				<span {...stylex.attrs(s.trail)}>
					<For each={[1, 0.78, 0.54, 0.32, 0.16]}>
						{(opacity) => (
							<span
								data-arrow-trail
								{...stylex.attrs(s.arrow, s.arrowColor(opacity))}
							>
								<Chevron />
							</span>
						)}
					</For>
				</span>
			</span>
			<span
				data-arrow-label
				class={[stylex.attrs(s.label).class, props.labelClassName]}
			>
				{props.children}
			</span>
		</button>
	)
}
