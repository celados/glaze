import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import { createMemo, createEffect } from 'solid-js'

import { attachImageReveal, type ImageRevealOptions } from './motion'
import { imageRevealStyles as s } from './styles'
export type { ImageRevealPreset } from './motion'
export type ImageRevealProps = ImageRevealOptions & {
	alt: string
	styles?: stylex.StyleXStyles
}
export function ImageReveal(props: ImageRevealProps) {
	let controller: ReturnType<typeof attachImageReveal> | undefined
	const options = createMemo(() => ({
		src: props.src,
		loading: props.loading,
		preset: props.preset,
		paused: props.paused,
		onError: props.onError,
	}))
	const ref = motion<HTMLElement>((root) => {
		controller = attachImageReveal(root, options())
		return () => {
			controller?.destroy()
			controller = undefined
		}
	})
	createEffect(options, (next) => {
		controller?.update(next)
	})
	return (
		<div
			ref={ref}
			data-image-reveal=""
			aria-busy="true"
			{...stylex.attrs(s.root, props.styles)}
		>
			<img
				src={props.src || undefined}
				alt={props.alt}
				{...stylex.attrs(s.image)}
			/>
			<canvas
				data-image-shader=""
				aria-hidden="true"
				{...stylex.attrs(s.canvas)}
			/>
			<canvas
				data-image-overlay=""
				aria-hidden="true"
				{...stylex.attrs(s.canvas)}
			/>
			<span data-image-label="" role="status" {...stylex.attrs(s.label)}>
				Generating image…
			</span>
		</div>
	)
}
