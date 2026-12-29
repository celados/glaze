import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import { createMemo, createEffect } from 'solid-js'

import { attachThinkingOrb, type ThinkingOrbOptions } from './motion'
import { thinkingOrbStyles as s } from './styles'
export type { OrbState, OrbSize } from './motion'
export type ThinkingOrbProps = ThinkingOrbOptions & {
	label?: string
	decorative?: boolean
	styles?: stylex.StyleXStyles
}
export function ThinkingOrb(props: ThinkingOrbProps) {
	let controller: ReturnType<typeof attachThinkingOrb> | undefined
	const options = createMemo(() => ({
		state: props.state,
		size: props.size,
		speed: props.speed,
		paused: props.paused,
	}))
	const ref = motion<HTMLCanvasElement>((canvas) => {
		controller = attachThinkingOrb(canvas, options())
		return () => {
			controller?.destroy()
			controller = undefined
		}
	})
	createEffect(options, (next) => {
		controller?.update(next)
	})
	return (
		<canvas
			ref={ref}
			{...stylex.attrs(s.root, s.size(props.size ?? 64), props.styles)}
			role={props.decorative ? undefined : 'img'}
			aria-hidden={props.decorative ? 'true' : undefined}
			aria-label={
				props.decorative
					? undefined
					: (props.label ?? `${props.state ?? 'working'}…`)
			}
		/>
	)
}
