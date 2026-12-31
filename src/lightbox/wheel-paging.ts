import { createEffect } from 'solid-js'

import type { SlidesGeometry } from './lightbox-slides-geometry'
import type { Ref } from './ref'

import {
	glideInlineScroll,
	readInlineScroll,
	type TextDirection,
} from './lightbox-direction'
import {
	slideIndexFromInlinePosition,
	slideInlinePositionForIndex,
} from './lightbox-slides-geometry'
import { chainCanScrollVertically } from './touch-scroll-containment'
import { createMouseWheelReader } from './wheel-device'

// ---------------------------------------------------------------------------
// Mouse wheel paging: a wheel has one axis, so turning it is the sideways swipe
// of a trackpad. It scrolls the Slides scroller itself rather than navigating,
// so everything a swipe drives (the active index, the thumbnail strip, the
// navigation lock) follows the same way, and like a swipe it stops at the first
// and last slide even with `loop`.
//
// Glaze's own; ramka leaves the mouse wheel alone (docs/provenance.md).
// ---------------------------------------------------------------------------

interface WheelPagingOptions {
	contentRef: Ref<HTMLElement | null>
	/** When mounted, only a wheel over Stage pages (as for the pull). */
	stageRef: Ref<HTMLElement | null>
	slidesViewportRef: Ref<HTMLElement | null>
	slidesGeometryRef: Ref<SlidesGeometry>
	/** Set by Slides while it scrolls, this glide included. */
	navigationLockedRef: Ref<boolean>
	getZoom: () => number
	dir: () => TextDirection
	/** Accessor; torn down while it returns true. */
	disabled: () => boolean
}

export function createWheelPaging(options: WheelPagingOptions) {
	createEffect(
		() => ({ dir: options.dir(), disabled: options.disabled() }),
		({ dir, disabled }) => {
			const content = options.contentRef.current
			if (disabled || !content) return

			const isFromMouse = createMouseWheelReader()
			/** The slide the glide in flight lands on; `null` once at rest. */
			let gliding: number | null = null

			const handleWheel = (event: WheelEvent) => {
				if (!isFromMouse(event)) return
				if (event.defaultPrevented) return
				// Ctrl / ⌘ + wheel zooms; Shift + wheel is the browser's own sideways
				// scroll, as is a tilted wheel.
				if (event.ctrlKey || event.metaKey || event.shiftKey) return
				if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
				// Zoomed in, the wheel pans.
				if (options.getZoom() > 1 || content.hasAttribute('data-zooming')) {
					return
				}

				const target = event.target as Node | null
				const stage = options.stageRef.current
				if (stage && target && !stage.contains(target)) return
				// A caption or panel that scrolls keeps the wheel, at its ends too.
				if (
					chainCanScrollVertically(target, content, 1) ||
					chainCanScrollVertically(target, content, -1)
				) {
					return
				}

				const viewport = options.slidesViewportRef.current
				const geometry = options.slidesGeometryRef.current
				if (!viewport || geometry.count < 2) return

				if (!options.navigationLockedRef.current) gliding = null
				// Another gesture's scroll is in flight.
				else if (gliding === null) return

				// One slide per notch. A fast spin runs on from slide to slide without
				// getting more than one ahead of the photo on view.
				const current = slideIndexFromInlinePosition(
					readInlineScroll(viewport, dir),
					geometry,
				)
				const step = event.deltaY > 0 ? 1 : -1
				const next = Math.min(
					Math.max((gliding ?? current) + step, current - 1, 0),
					current + 1,
					geometry.count - 1,
				)
				if (next === (gliding ?? current)) return
				gliding = next
				glideInlineScroll(
					viewport,
					dir,
					slideInlinePositionForIndex(next, geometry),
					matchMedia('(prefers-reduced-motion: reduce)').matches
						? 'instant'
						: 'smooth',
				)
			}

			// Passive, like the pull's listener (see pull-to-dismiss.ts).
			content.addEventListener('wheel', handleWheel, { passive: true })
			return () => content.removeEventListener('wheel', handleWheel)
		},
	)
}
