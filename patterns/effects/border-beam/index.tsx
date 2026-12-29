import type { JSX } from '@solidjs/web'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import { createMemo, createEffect } from 'solid-js'

import { attachBorderBeam, type BorderBeamOptions } from './motion'
import { borderBeamStyles as s } from './styles'
export type BorderBeamProps = BorderBeamOptions & {
	children: JSX.Element
	styles?: stylex.StyleXStyles
}
export function BorderBeam(props: BorderBeamProps) {
	let controller: ReturnType<typeof attachBorderBeam> | undefined
	const options = createMemo(() => ({
		variant: props.variant,
		tone: props.tone,
		active: props.active,
		paused: props.paused,
		duration: props.duration,
		strength: props.strength,
		radius: props.radius,
	}))
	const ref = motion<HTMLDivElement>((element) => {
		controller = attachBorderBeam(element, options())
		return () => {
			controller?.destroy()
			controller = undefined
		}
	})
	createEffect(options, (next) => {
		controller?.update(next)
	})
	return (
		<div ref={ref} data-border-beam="" {...stylex.attrs(s.root, props.styles)}>
			{props.children}
		</div>
	)
}
