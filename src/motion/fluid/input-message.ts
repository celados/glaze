// What CSS cannot do in the InputMessage composer (FF registry/default/
// input-message.tsx): items of a list that pop in and whose siblings slide to
// their new slots (framer's `layout`, a shape shared across siblings), and a
// queued row that follows the pointer while it is dragged (framer's
// `Reorder`). Presence is never this module's: an item the component removes
// is gone at once and only the siblings move. Public as
// `@celados/glaze/motion/input-message`.

import { bindDrag, dragThreshold } from '@ui-sdk/core'
import { animate, type AnimationPlaybackControls } from 'motion'

import { prefersReducedMotion, resolveSpring } from './springs'

const ITEM = '[data-item-key]'

export type ComposerItemsOptions = {
	/** Scale of the hidden pose an item pops in from. @default 0.97 */
	popScale?: number
	/**
	 * Turns on drag reordering on y: a press that moves 3px drags the item, which
	 * follows the pointer, and this is told the keys in their new order each time
	 * its middle crosses a neighbour's. The component writes the order; the item
	 * springs into its slot on release.
	 */
	onReorder?: (keys: string[], event: PointerEvent) => void
}

type Item = {
	element: HTMLElement
	x: number
	y: number
	offset: { x: number; y: number }
	move?: AnimationPlaybackControls
	pop?: AnimationPlaybackControls
}

/**
 * A composer list's item motion.
 *
 * Requires: `list` is positioned and is its items' offset parent; each item is
 * a direct child with `data-item-key="<stable key>"`. Items present at attach
 * are placed, not animated. Writes each item's inline `opacity`, `transform`
 * (the pop) and `translate` (the slide and the drag), and `data-dragging` on a
 * dragged item. Options are read at attach. Returns the cleanup.
 */
export function attachComposerItems(
	list: HTMLElement,
	options: ComposerItemsOptions = {},
) {
	const items = new Map<string, Item>()
	const popScale = options.popScale ?? 0.97
	const keyOf = (element: HTMLElement) => element.dataset.itemKey ?? ''
	const present = () =>
		[...list.children].filter(
			(node): node is HTMLElement =>
				node instanceof HTMLElement && node.matches(ITEM),
		)
	const place = (item: Item) => {
		const { x, y } = item.offset
		item.element.style.translate = x || y ? `${x}px ${y}px` : ''
	}
	const settle = (item: Item, from: { x: number; y: number }) => {
		item.move?.stop()
		item.offset = { ...from }
		place(item)
		if (prefersReducedMotion() || (!from.x && !from.y)) {
			item.offset = { x: 0, y: 0 }
			place(item)
			return
		}
		const controls = animate(0, 1, {
			...resolveSpring(list, 'fast'),
			onUpdate: (progress) => {
				item.offset = { x: from.x * (1 - progress), y: from.y * (1 - progress) }
				place(item)
			},
		})
		item.move = controls
		controls.finished.then(
			() => {
				if (item.move !== controls) return
				item.move = undefined
				item.offset = { x: 0, y: 0 }
				place(item)
			},
			() => {},
		)
	}
	const pop = (element: HTMLElement) => {
		const reduced = prefersReducedMotion()
		element.style.opacity = '0'
		if (!reduced) element.style.transform = `scale(${popScale})`
		const controls = animate(
			element,
			reduced ? { opacity: [0, 1] } : { opacity: [0, 1], scale: [popScale, 1] },
			resolveSpring(list, 'fast'),
		)
		controls.finished.then(
			() => {
				element.style.transform = ''
				element.style.opacity = ''
			},
			() => {},
		)
		return controls
	}

	let dragging: {
		item: Item
		startY: number
		grabY: number
		reported: string
	} | null = null
	let pointerY = 0

	const reconcile = (initial: boolean) => {
		const elements = present()
		const seen = new Set<string>()
		for (const element of elements) {
			const key = keyOf(element)
			seen.add(key)
			const known = items.get(key)
			if (!known || known.element !== element) {
				known?.move?.stop()
				known?.pop?.stop()
				const item: Item = {
					element,
					x: element.offsetLeft,
					y: element.offsetTop,
					offset: { x: 0, y: 0 },
				}
				items.set(key, item)
				if (!initial) item.pop = pop(element)
				continue
			}
			const x = element.offsetLeft
			const y = element.offsetTop
			if (dragging?.item === known) {
				known.x = x
				known.y = y
				drag(pointerY)
				continue
			}
			// Where it shows now (its slot plus the running offset) to its new slot.
			const from = {
				x: known.x + known.offset.x - x,
				y: known.y + known.offset.y - y,
			}
			known.x = x
			known.y = y
			if (from.x || from.y) settle(known, from)
		}
		for (const [key, item] of items)
			if (!seen.has(key)) {
				item.move?.stop()
				item.pop?.stop()
				items.delete(key)
			}
	}

	const observer = new MutationObserver(() => reconcile(false))
	observer.observe(list, { childList: true })
	// A width change rewraps the tiles: re-measure, do not animate.
	const resize = new ResizeObserver(() => {
		for (const item of items.values()) {
			if (item.move || dragging?.item === item) continue
			item.x = item.element.offsetLeft
			item.y = item.element.offsetTop
		}
	})
	resize.observe(list)
	reconcile(true)

	// --- drag ---------------------------------------------------------------
	const drag = (y: number, event?: PointerEvent) => {
		const state = dragging
		if (!state) return
		pointerY = y
		const { item } = state
		item.move?.stop()
		item.offset = { x: 0, y: y - state.startY + (state.grabY - item.y) }
		place(item)
		if (!event || !options.onReorder) return
		const center = item.y + item.offset.y + item.element.offsetHeight / 2
		const others = present().filter((element) => element !== item.element)
		const index = others.filter(
			(element) => element.offsetTop + element.offsetHeight / 2 < center,
		).length
		const keys = others.map(keyOf)
		keys.splice(index, 0, keyOf(item.element))
		const joined = keys.join('\n')
		const current = present().map(keyOf).join('\n')
		if (joined === current || joined === state.reported) return
		state.reported = joined
		options.onReorder(keys, event)
	}
	let stopDrag: (() => void) | undefined
	const onDown = (event: PointerEvent) => {
		if (stopDrag || !options.onReorder || event.defaultPrevented) return
		if (event.button !== 0 || !(event.target instanceof Element)) return
		if (event.target.closest('button, a, input, textarea')) return
		const element = event.target.closest<HTMLElement>(ITEM)
		if (!element || element.parentElement !== list) return
		const item = items.get(keyOf(element))
		if (!item) return
		const startY = event.clientY
		stopDrag = bindDrag(list, event, {
			threshold: dragThreshold,
			onMove: ({ y, event: move }) => {
				if (!dragging) {
					if (Math.abs(y - startY) < dragThreshold) return
					dragging = { item, startY, grabY: item.y, reported: '' }
					element.setAttribute('data-dragging', '')
					element.style.zIndex = '1'
				}
				drag(y, move)
			},
			onEnd: () => {
				stopDrag = undefined
				if (!dragging) return
				dragging = null
				element.removeAttribute('data-dragging')
				element.style.zIndex = ''
				settle(item, item.offset)
			},
		})
	}
	list.addEventListener('pointerdown', onDown)

	return () => {
		list.removeEventListener('pointerdown', onDown)
		stopDrag?.()
		if (dragging) {
			dragging.item.element.removeAttribute('data-dragging')
			dragging.item.element.style.zIndex = ''
		}
		observer.disconnect()
		resize.disconnect()
		for (const item of items.values()) {
			item.move?.stop()
			item.pop?.stop()
		}
		items.clear()
	}
}
