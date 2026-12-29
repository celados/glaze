import type { OrbState, OrbSize } from './vendor/orb/types'

import {
	observeVisualEnvironment,
	type VisualEnvironment,
} from '../../shared/visual-environment.motion'
import { paintFrame } from './vendor/orb/engine/core'
import { MODE_FRAMES } from './vendor/orb/engine/registry'
import { resolvePreset } from './vendor/orb/presets'
export type { OrbState, OrbSize } from './vendor/orb/types'
export type ThinkingOrbOptions = {
	state?: OrbState
	size?: OrbSize
	speed?: number
	paused?: boolean
}

export function attachThinkingOrb(
	canvas: HTMLCanvasElement,
	initial: ThinkingOrbOptions = {},
) {
	const context = canvas.getContext('2d')
	let options = initial
	let environment: VisualEnvironment = {
		dark: false,
		reduced: false,
		visible: true,
	}
	let frame = 0
	let time = 0.6
	let previous = 0
	const draw = () => {
		if (!context) return
		const size = options.size ?? 64
		const dpr = Math.min(devicePixelRatio || 1, 2)
		if (canvas.width !== Math.round(size * dpr))
			canvas.width = canvas.height = Math.round(size * dpr)
		context.setTransform(dpr, 0, 0, dpr, 0, 0)
		context.clearRect(0, 0, size, size)
		const preset = resolvePreset(options.state ?? 'working', size)
		paintFrame(
			context,
			MODE_FRAMES[preset.mode](size, time * preset.speed, preset.opts),
			environment.dark,
		)
	}
	const tick = (now: number) => {
		// Accumulated time freezes on pause and avoids a jump when the tab returns.
		if (previous)
			time +=
				Math.min((now - previous) / 1000, 0.1) * Math.max(0, options.speed ?? 1)
		previous = now
		draw()
		frame = requestAnimationFrame(tick)
	}
	const sync = () => {
		cancelAnimationFrame(frame)
		previous = 0
		draw()
		if (
			context &&
			!options.paused &&
			!environment.reduced &&
			environment.visible &&
			options.speed !== 0
		)
			frame = requestAnimationFrame(tick)
	}
	const stop = observeVisualEnvironment(canvas, (next) => {
		environment = next
		sync()
	})
	return {
		update(next: ThinkingOrbOptions) {
			options = next
			sync()
		},
		destroy() {
			stop()
			cancelAnimationFrame(frame)
		},
	}
}
