import { animate, type AnimationPlaybackControls } from 'motion'

import { layoutSpring } from './presets'

// The sliding highlight of the search blocks (command-palette,
// morphing-search): one `[data-search-highlight]` pill inside `list` follows
// the row UI SDK's Command marks `data-highlighted`. `list` is the rows' box
// (it scrolls with them), so offsets are taken against it.
export function attachSearchCursor(
	list: HTMLElement,
	options: { command?: boolean } = {},
) {
	const highlight = list.querySelector<HTMLElement>('[data-search-highlight]')!,
		reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let control: AnimationPlaybackControls | undefined,
		current:
			| { left: number; top: number; width: number; height: number }
			| undefined,
		disposed = false
	const update = () => {
		const row = list.querySelector<HTMLElement>(
			'[role="option"][data-highlighted]',
		)
		if (!row) {
			control?.stop()
			highlight.style.opacity = '0'
			current = undefined
			return
		}
		const box = row.getBoundingClientRect(),
			parent = list.getBoundingClientRect(),
			next = {
				left: box.left - parent.left,
				top: box.top - parent.top,
				width: box.width,
				height: box.height,
			},
			from = current ?? next
		control?.stop()
		highlight.style.opacity = '1'
		const paint = (p: number) => {
			if (disposed) return
			const ratio = reduced.matches ? 1 : p
			current = {
				left: from.left + (next.left - from.left) * ratio,
				top: from.top + (next.top - from.top) * ratio,
				width: from.width + (next.width - from.width) * ratio,
				height: from.height + (next.height - from.height) * ratio,
			}
			highlight.style.left = `${current.left}px`
			highlight.style.top = `${current.top}px`
			highlight.style.width = `${current.width}px`
			highlight.style.height = `${current.height}px`
		}
		if (!current || reduced.matches) {
			paint(1)
			return
		}
		control = animate(0, 1, {
			...(options.command
				? { type: 'spring' as const, stiffness: 480, damping: 38 }
				: layoutSpring),
			onUpdate: paint,
		})
	}
	const observer = new MutationObserver(update),
		resize = new ResizeObserver(update)
	observer.observe(list, {
		subtree: true,
		childList: true,
		attributes: true,
		attributeFilter: ['data-highlighted'],
	})
	resize.observe(list)
	reduced.addEventListener('change', update)
	update()
	return () => {
		disposed = true
		control?.stop()
		observer.disconnect()
		resize.disconnect()
		reduced.removeEventListener('change', update)
		for (const property of ['opacity', 'top', 'left', 'width', 'height'])
			highlight.style.removeProperty(property)
	}
}
