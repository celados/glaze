import { springValue, styleEffect } from 'motion'

import { mouseSpring } from '../../shared/presets'
/**
 * BeUI magnetic.tsx: decorative follow only, never turns children into
 * controls.
 */
export function attachMagnetic(
	element: HTMLElement,
	strength: () => number = () => 0.35,
) {
	const original = element.style.transform
	const reduced = matchMedia('(prefers-reduced-motion: reduce)'),
		hover = matchMedia('(hover: hover) and (pointer: fine)')
	const x = springValue<number>(0, mouseSpring),
		y = springValue<number>(0, mouseSpring),
		stop = styleEffect(element, { x, y })
	const enabled = () => !reduced.matches && hover.matches
	const move = (event: PointerEvent) => {
		if (!enabled() || event.pointerType === 'touch') return
		const rect = element.getBoundingClientRect()
		x.set((event.clientX - rect.left - rect.width / 2) * strength())
		y.set((event.clientY - rect.top - rect.height / 2) * strength())
	}
	const leave = () => {
		x.set(0)
		y.set(0)
	}
	const policy = () => {
		if (!enabled()) {
			x.jump(0)
			y.jump(0)
		}
	}
	element.addEventListener('pointermove', move)
	element.addEventListener('pointerleave', leave)
	reduced.addEventListener('change', policy)
	hover.addEventListener('change', policy)
	return () => {
		element.removeEventListener('pointermove', move)
		element.removeEventListener('pointerleave', leave)
		reduced.removeEventListener('change', policy)
		hover.removeEventListener('change', policy)
		stop()
		x.destroy()
		y.destroy()
		element.style.transform = original
	}
}
