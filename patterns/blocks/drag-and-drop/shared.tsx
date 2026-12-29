import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createEffect } from 'solid-js'

// Shared pieces of the drag-and-drop patterns: UI SDK's drag-and-drop
// behaviors (createReorder, createTransfer, createTreeReorder) own what moves,
// the keyboard path and the announcements; @celados/glaze/stylex/dnd and
// motion/dnd draw. The guide is skills/glaze/references/drag-and-drop.md.

export const shared = stylex.create({
	muted: { color: colors.mutedForeground, fontSize: size.caption },
	grow: {
		flexGrow: 1,
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
})

/** Run after Solid has committed the current writes and the browser laid out. */
export const afterRender = (fn: () => void) =>
	requestAnimationFrame(() => requestAnimationFrame(fn))

/**
 * Focus `target` when a move left focus nowhere: reordering moves an item's
 * DOM, and a menu's focus restore can then miss its trigger.
 */
export function keepFocusOn(target: HTMLElement | null | undefined) {
	const active = document.activeElement
	if (!active || active === document.body || active.closest('[role="menu"]'))
		target?.focus()
}

const reduced = () =>
	typeof window !== 'undefined' &&
	window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Animates the elements marked `data-flip` under `root` from where they were
 * to where they are after each change of `track` (an order), so the others
 * make room instead of jumping. Ported from UI SDK's sink motion tiles
 * (vercel-labs/ui apps/docs/app/sink/tiles/motion.tsx, Apache-2.0).
 */
export function createFlip(
	root: () => HTMLElement | undefined,
	track: () => unknown,
) {
	let last = new Map<string, { x: number; y: number }>()
	createEffect(track, () => {
		const element = root()
		if (!element) return
		const next = new Map<string, { x: number; y: number }>()
		const calm = reduced()
		for (const item of element.querySelectorAll<HTMLElement>('[data-flip]')) {
			const id = item.dataset.flip!
			const box = item.getBoundingClientRect()
			const at = { x: box.left, y: box.top }
			const was = last.get(id)
			next.set(id, at)
			if (!was || calm) continue
			const dx = was.x - at.x
			const dy = was.y - at.y
			if (dx || dy)
				item.animate(
					[{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }],
					{ duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
				)
		}
		last = next
	})
}
