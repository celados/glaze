import { motion } from '@celados/glaze/motion'
import { createEffect, untrack } from 'solid-js'

import { attachPress, type PressOptions } from './press'

/** A press-and-hover scale ref for a control (`ref={compactPress(0.94)}`). */
export function compactPress(
	scale = 0.96,
	hover = 1,
	spring?: PressOptions['spring'],
) {
	return motion<HTMLElement>((element) =>
		attachPress(element, {
			spring,
			pressScale: () => scale,
			hoverScale: () => hover,
		}),
	)
}

/**
 * Binds a motion attachment to a reactive read. Reads stay in Solid's compute
 * phase, never inside an imperative Motion callback: the attachment sees the
 * latest value through `state()` and re-syncs when `read` changes.
 */
export function compactMotion<T>(
	read: () => T,
	attach: (
		element: HTMLElement,
		options: {
			state: () => T
			onController: (controller: { sync: () => void }) => void
		},
	) => () => void,
) {
	let state = untrack(read)
	let controller: { sync: () => void } | undefined
	createEffect(read, (next) => {
		state = next
		controller?.sync()
	})
	return motion<HTMLElement>((element) => {
		const dispose = attach(element, {
			state: () => state,
			onController: (next) => {
				controller = next
			},
		})
		return () => {
			controller = undefined
			dispose()
		}
	})
}
