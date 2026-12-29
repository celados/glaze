import type { JSX } from '@solidjs/web'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import { createMemo } from 'solid-js'

import { attachMagnetic } from './motion'
import { magneticStyles as s } from './styles'
export interface MagneticProps {
	children: JSX.Element
	strength?: number
	class?: string
	styles?: stylex.StyleXStyles
}
export function Magnetic(props: MagneticProps) {
	const strength = createMemo(() => props.strength ?? 0.35)
	const ref = motion((element) => attachMagnetic(element, strength))
	return (
		<div
			ref={ref}
			{...stylex.props(s.root, props.styles)}
			class={[stylex.props(s.root, props.styles).class, props.class]}
		>
			{props.children}
		</div>
	)
}
