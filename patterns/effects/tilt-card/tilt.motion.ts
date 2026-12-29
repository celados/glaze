import { motionValue, springValue, styleEffect, transformValue } from 'motion'

import { tiltPreset, type TiltPreset } from '../../shared/presets'
import { tiltAt } from './geometry'

export function attachTilt(
	element: HTMLElement,
	preset: TiltPreset = tiltPreset,
) {
	const glare = element.querySelector<HTMLElement>('[data-glare]')
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const hover = matchMedia('(hover: hover) and (pointer: fine)')
	const rx = springValue<number>(0, preset.spring),
		ry = springValue<number>(0, preset.spring)
	const gx = motionValue(50),
		gy = motionValue(50)
	const transform = transformValue(
		() =>
			`perspective(${preset.perspective}px) rotateX(${rx.get()}deg) rotateY(${ry.get()}deg)`,
	)
	// currentColor follows theme changes and is valid before the ref enters the document.
	const background = transformValue(
		() =>
			`radial-gradient(circle at ${gx.get()}% ${gy.get()}%, currentColor, transparent 50%)`,
	)
	const stopStyle = styleEffect(element, { transform })
	const stopGlare = glare ? styleEffect(glare, { background }) : () => {}
	const enabled = () => !reduced.matches && hover.matches
	const policy = () => {
		if (glare) glare.hidden = !enabled()
		if (!enabled()) {
			rx.jump(0)
			ry.jump(0)
		}
	}
	const move = (event: PointerEvent) => {
		if (!enabled() || event.pointerType === 'touch') return
		const value = tiltAt(
			{ x: event.clientX, y: event.clientY },
			element.getBoundingClientRect(),
			preset.max,
		)
		rx.set(value.rotateX)
		ry.set(value.rotateY)
		gx.set(value.glareX)
		gy.set(value.glareY)
	}
	const leave = () => {
		rx.set(0)
		ry.set(0)
	}
	policy()
	element.addEventListener('pointermove', move)
	element.addEventListener('pointerleave', leave)
	reduced.addEventListener('change', policy)
	hover.addEventListener('change', policy)
	return () => {
		element.removeEventListener('pointermove', move)
		element.removeEventListener('pointerleave', leave)
		reduced.removeEventListener('change', policy)
		hover.removeEventListener('change', policy)
		stopStyle()
		stopGlare()
		;[rx, ry, gx, gy, transform, background].forEach((value) => value.destroy())
	}
}
