import type { AnimationPlaybackControlsWithThen } from 'motion-dom'

import { animate } from 'motion'

import { metallicDrift, metallicShimmer } from '../../shared/presets'

export type MetallicButtonMotionOptions = {
	paused: () => boolean
}

export function attachMetallicButton(
	element: HTMLElement,
	options: MetallicButtonMotionOptions,
) {
	const silver = element.querySelector<HTMLElement>('[data-metallic-silver]')
	const shimmer = element.querySelector<HTMLElement>('[data-metallic-shimmer]')
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let drift: AnimationPlaybackControlsWithThen | undefined
	let glow: AnimationPlaybackControlsWithThen | undefined

	const stopDrift = () => {
		drift?.stop()
		drift = undefined
		silver?.style.setProperty('transform', 'none')
	}
	const stopGlow = () => {
		glow?.stop()
		glow = undefined
	}
	const policy = () => {
		if (options.paused() || reduced.matches) {
			stopDrift()
			stopGlow()
			shimmer?.style.setProperty('transform', 'none')
			return
		}
		if (!drift && silver)
			drift = animate(
				silver,
				{ x: ['0%', '13%', '0%'] },
				{ ...metallicDrift, repeat: Infinity },
			)
	}
	const enter = () => {
		if (options.paused() || reduced.matches || !shimmer) return
		stopGlow()
		glow = animate(shimmer, { x: '310%' }, metallicShimmer)
	}
	const leave = () => {
		if (options.paused() || reduced.matches || !shimmer) return
		stopGlow()
		glow = animate(shimmer, { x: '0%' }, metallicShimmer)
	}

	element.addEventListener('pointerenter', enter)
	element.addEventListener('pointerleave', leave)
	reduced.addEventListener('change', policy)
	policy()

	return () => {
		element.removeEventListener('pointerenter', enter)
		element.removeEventListener('pointerleave', leave)
		reduced.removeEventListener('change', policy)
		stopDrift()
		stopGlow()
	}
}
