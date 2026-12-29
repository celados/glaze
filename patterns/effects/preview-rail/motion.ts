import { springValue, styleEffect } from 'motion'

import { layoutSpring } from '../../shared/presets'
export function attachPreviewTick(element: HTMLElement) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)'),
		scale = springValue(Number(element.dataset.scale ?? 0.25), layoutSpring)
	let stopStyle = () => {},
		axis = ''
	const update = () => {
		const nextAxis =
			element.dataset.orientation === 'horizontal' ? 'scaleY' : 'scaleX'
		if (axis !== nextAxis) {
			stopStyle()
			element.style.transform = ''
			axis = nextAxis
			stopStyle = styleEffect(element, { [axis]: scale })
		}
		if (reduced.matches) scale.jump(Number(element.dataset.scale))
		else scale.set(Number(element.dataset.scale))
	}
	update()
	const observer = new MutationObserver(update)
	observer.observe(element, {
		attributes: true,
		attributeFilter: ['data-scale', 'data-orientation'],
	})
	reduced.addEventListener('change', update)
	return () => {
		observer.disconnect()
		reduced.removeEventListener('change', update)
		stopStyle()
		scale.destroy()
	}
}
export function attachPreviewPosition(root: HTMLElement) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)'),
		x = springValue<number>(0, layoutSpring),
		y = springValue<number>(0, layoutSpring)
	let shell: HTMLElement | null = null,
		stopStyle = () => {},
		pending = false,
		disposed = false
	const update = () => {
		const next = root.querySelector<HTMLElement>('[data-preview-surface]'),
			nextContent =
				next?.querySelector<HTMLElement>('[data-preview-content]') ?? null,
			id = root.dataset.previewId ?? ''
		if (!next || !nextContent) {
			shell = null
			stopStyle()
			return
		}
		const changed = next !== shell
		if (changed) {
			stopStyle()
			shell = next
			stopStyle = styleEffect(next, { x, y })
		}
		const slots = Array.from(
				root.querySelectorAll<HTMLElement>('[data-preview-slot]'),
			),
			slot = slots.find((element) => element.dataset.previewSlot === id)
		if (!slot || !next.offsetParent) return
		const container = next.offsetParent.getBoundingClientRect(),
			target = slot.getBoundingClientRect(),
			horizontal = root.dataset.orientation === 'horizontal',
			before = root.dataset.previewSide === 'before'
		const targetX = horizontal
			? target.left + target.width / 2 - container.left - next.offsetWidth / 2
			: target.left -
				container.left +
				(before ? target.width - next.offsetWidth : 0)
		const targetY = horizontal
			? target.top + target.height - container.top - 48 - next.offsetHeight
			: target.top + target.height / 2 - container.top - next.offsetHeight / 2
		if (changed || reduced.matches) {
			x.jump(targetX)
			y.jump(targetY)
			// styleEffect flushes on the next frame; position before revealing the new surface.
			next.style.transform = `translateX(${targetX}px) translateY(${targetY}px)`
		} else {
			x.set(targetX)
			y.set(targetY)
		}
		next.style.visibility = 'visible'
		// The source mounts a fresh initial={false} presence per item: only the shared layout moves.
	}
	const schedule = () => {
		if (pending) return
		pending = true
		queueMicrotask(() => {
			pending = false
			if (!disposed) update()
		})
	}
	const observer = new MutationObserver(schedule)
	observer.observe(root, {
		subtree: true,
		childList: true,
		characterData: true,
		attributes: true,
		attributeFilter: [
			'data-preview-id',
			'data-orientation',
			'data-preview-side',
		],
	})
	const resize = new ResizeObserver(schedule)
	resize.observe(root)
	window.addEventListener('resize', schedule)
	reduced.addEventListener('change', schedule)
	update()
	return () => {
		disposed = true
		observer.disconnect()
		resize.disconnect()
		window.removeEventListener('resize', schedule)
		reduced.removeEventListener('change', schedule)
		stopStyle()
		x.destroy()
		y.destroy()
	}
}
