import type { JSX } from '@solidjs/web'

import { motion } from '@celados/glaze/motion'
import { button, type ButtonStyleOptions } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import { createMemo, omit } from 'solid-js'

import { buttonStyles as m } from '../../shared/beui-button'
import { attachMagneticButton } from './motion'

/**
 * Magnetic pull (beUI) around a `button()` element: the button options plus
 * native button attributes. Glyphs use `buttonStyle().icon()`.
 */
export type MagneticButtonProps = JSX.ButtonHTMLAttributes<HTMLButtonElement> &
	ButtonStyleOptions & {
		strength?: number
		styles?: stylex.StyleXStyles
	}

export function MagneticButton(props: MagneticButtonProps) {
	const rest = omit(
		props,
		'strength',
		'children',
		'variant',
		'size',
		'shape',
		'iconOnly',
		'leadingIcon',
		'trailingIcon',
		'active',
		'styles',
		'class',
	)
	const strength = createMemo(() => props.strength ?? 0.25)
	const magnetic = motion((element) =>
		attachMagneticButton(element, {
			strength,
		}),
	)
	const look = () =>
		button(
			{
				variant: props.variant,
				size: props.size,
				shape: props.shape,
				iconOnly: props.iconOnly,
				leadingIcon: props.leadingIcon,
				trailingIcon: props.trailingIcon,
				active: props.active,
			},
			props.styles,
		)
	return (
		<span {...stylex.attrs(m.magneticWrapper)} ref={magnetic}>
			<button
				type="button"
				{...rest}
				{...look()}
				class={[look().class, props.class]}
			>
				{props.children}
			</button>
		</span>
	)
}
