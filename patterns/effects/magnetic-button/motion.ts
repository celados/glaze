import { motionValue, springValue, styleEffect } from 'motion-dom'

import { mouseSpring } from '../../shared/presets'

export type MagneticButtonMotionOptions = {
	strength: () => number
}

export function attachMagneticButton(
	element: HTMLElement,
	options: MagneticButtonMotionOptions,
) {
	const hover = matchMedia('(hover: hover) and (pointer: fine)')
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const targetX = motionValue(0)
	const targetY = motionValue(0)
	const x = springValue(targetX, mouseSpring)
	const y = springValue(targetY, mouseSpring)

	const enabled = () => hover.matches && !reduced.matches
	const move = (event: PointerEvent) => {
		if (!enabled()) return
		const rect = element.getBoundingClientRect()
		targetX.set(
			(event.clientX - rect.left - rect.width / 2) * options.strength(),
		)
		targetY.set(
			(event.clientY - rect.top - rect.height / 2) * options.strength(),
		)
	}
	const leave = () => {
		targetX.set(0)
		targetY.set(0)
	}
	const policy = () => {
		if (enabled()) return
		leave()
	}

	element.addEventListener('pointermove', move)
	element.addEventListener('pointerleave', leave)
	hover.addEventListener('change', policy)
	reduced.addEventListener('change', policy)
	const disposeStyles = styleEffect(element, { x, y })
	policy()

	return () => {
		element.removeEventListener('pointermove', move)
		element.removeEventListener('pointerleave', leave)
		hover.removeEventListener('change', policy)
		reduced.removeEventListener('change', policy)
		disposeStyles()
		targetX.destroy()
		targetY.destroy()
		x.destroy()
		y.destroy()
	}
}
