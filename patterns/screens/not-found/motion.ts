import { springValue, styleEffect } from 'motion'

import { panelSpring } from '../../shared/presets'
/**
 * BeUI not-found/stacked.tsx: the three cards retain velocity when the pointer
 * reverses.
 */
export function attachNotFoundStack(root: HTMLElement) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)'),
		hover = matchMedia('(hover: hover) and (pointer: fine)')
	const cards = Array.from(root.children) as HTMLElement[]
	const slots = cards.map((element) => {
		const values = {
			x: springValue<number>(0, panelSpring),
			y: springValue<number>(0, panelSpring),
			rotate: springValue<number>(0, panelSpring),
		}
		return {
			values,
			stop: styleEffect(element, values),
			element,
			original: element.style.transform,
		}
	})
	let active = false
	const update = () => {
		const enabled = !reduced.matches && hover.matches && active
		slots.forEach((slot, index) => {
			const target = enabled
				? index === 0
					? { x: -28, y: 8, rotate: -9 }
					: index === 1
						? { x: 28, y: 8, rotate: 9 }
						: { x: 0, y: -6, rotate: 0 }
				: { x: 0, y: 0, rotate: 0 }
			for (const key of ['x', 'y', 'rotate'] as const)
				if (reduced.matches || !hover.matches)
					slot.values[key].jump(target[key])
				else slot.values[key].set(target[key])
		})
	}
	const enter = (event: PointerEvent) => {
			if (event.pointerType === 'touch' || event.buttons) return
			active = true
			update()
		},
		leave = () => {
			active = false
			update()
		}
	root.addEventListener('pointerenter', enter)
	root.addEventListener('pointerleave', leave)
	reduced.addEventListener('change', update)
	hover.addEventListener('change', update)
	return () => {
		root.removeEventListener('pointerenter', enter)
		root.removeEventListener('pointerleave', leave)
		reduced.removeEventListener('change', update)
		hover.removeEventListener('change', update)
		slots.forEach((slot) => {
			slot.stop()
			Object.values(slot.values).forEach((value) => value.destroy())
			slot.element.style.transform = slot.original
		})
	}
}
export function attachNotFoundSpotlight(root: HTMLElement) {
	const text = root.querySelector<HTMLElement>('[data-spotlight-code]')!,
		reduced = matchMedia('(prefers-reduced-motion: reduce)'),
		hover = matchMedia('(hover: hover) and (pointer: fine)')
	let x = 50,
		y = 50
	const update = () => {
		const enabled = !reduced.matches && hover.matches
		const mask = enabled
			? `radial-gradient(220px circle at ${x}% ${y}%, #000 25%, transparent 72%)`
			: 'none'
		text.style.maskImage = mask
		// oxlint-disable-next-line typescript/no-deprecated -- Safari needs the -webkit- prefixed property beside mask-image
		text.style.webkitMaskImage = mask
		text.style.color = enabled ? 'white' : 'rgb(255 255 255 / .9)'
	}
	const move = (event: PointerEvent) => {
		if (reduced.matches || !hover.matches || event.pointerType === 'touch')
			return
		const rect = root.getBoundingClientRect()
		x = ((event.clientX - rect.left) / rect.width) * 100
		y = ((event.clientY - rect.top) / rect.height) * 100
		update()
	}
	root.addEventListener('pointermove', move)
	reduced.addEventListener('change', update)
	hover.addEventListener('change', update)
	update()
	return () => {
		root.removeEventListener('pointermove', move)
		reduced.removeEventListener('change', update)
		hover.removeEventListener('change', update)
		text.style.removeProperty('mask-image')
		text.style.removeProperty('-webkit-mask-image')
		text.style.removeProperty('color')
	}
}
const glyphs = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&@$?/\\'
export function attachNotFoundScramble(element: HTMLElement) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let frame = 0
	const update = () => {
		cancelAnimationFrame(frame)
		const text = element.dataset.scramble ?? ''
		element.textContent = text
		if (reduced.matches) return
		const chars = text.split(''),
			start = performance.now()
		let last = 0
		const tick = (now: number) => {
			if (now - last >= 45) {
				last = now
				const settled = Math.floor(
					Math.min((now - start) / 700, 1) * chars.length,
				)
				element.textContent = chars
					.map((char, index) =>
						index < settled || char === ' '
							? char
							: glyphs[Math.floor(Math.random() * glyphs.length)],
					)
					.join('')
			}
			if (now - start < 700) frame = requestAnimationFrame(tick)
			else element.textContent = text
		}
		frame = requestAnimationFrame(tick)
	}
	const changes = new MutationObserver(update)
	changes.observe(element, {
		attributes: true,
		attributeFilter: ['data-scramble'],
	})
	reduced.addEventListener('change', update)
	update()
	return () => {
		cancelAnimationFrame(frame)
		changes.disconnect()
		reduced.removeEventListener('change', update)
	}
}
