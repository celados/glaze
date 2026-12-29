import type { JSX } from '@solidjs/web'

import { createSignal, onSettled, omit } from 'solid-js'

import { useLightboxContext } from './context'
import { LightboxThumbnailGroupDataAttributes } from './lightbox-data-attributes'
import { arrowKeyIndexDelta } from './lightbox-direction'
import { LightboxThumbnailGroupContext } from './thumbnail-group-context'
import { useLightboxThumbnailStripContextOptional } from './thumbnail-strip-context'

export interface LightboxThumbnailGroupProps extends Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'ref'
> {
	ref?: (el: HTMLDivElement) => void
}

/**
 * Container for Lightbox.Thumbnail buttons.
 * Uses role="tablist": each child Thumbnail has role="tab".
 * Keyboard navigation: arrow keys with roving tabindex.
 */
export function LightboxThumbnailGroup(
	props: LightboxThumbnailGroupProps,
): JSX.Element {
	const rest = omit(props, 'ref', 'onKeyDown', 'onFocusIn', 'onFocusOut')
	const ctx = useLightboxContext()
	const thumbnailStrip = useLightboxThumbnailStripContextOptional()

	const [focusWithin, setFocusWithin] = createSignal(false)
	const thumbs = new Map<number, HTMLElement>()

	const registerThumb = (index: number, node: HTMLElement | null) => {
		if (node) thumbs.set(index, node)
		else thumbs.delete(index)
	}
	const getThumb = (index: number) => thumbs.get(index) ?? null

	// Announce this tablist so `Lightbox.Item`s adopt `tabpanel` semantics and
	// associate with their controlling tab (the APG "tabbed carousel" variant).
	onSettled(() => {
		return ctx.registerTablist()
	})

	const handleKeyDown = (
		event: KeyboardEvent & { currentTarget: HTMLDivElement; target: Element },
	) => {
		fire(props.onKeyDown, event)
		const activeIndex = ctx.activeIndex()
		const itemCount = ctx.itemCount()
		let nextIndex: number | null = null
		// Same mapping as Content's handler (shared helper) so the tablist and
		// the stage can never disagree about which key advances.
		const delta = arrowKeyIndexDelta(event.key, ctx.dir())

		if (delta !== 0) {
			nextIndex = ctx.loop()
				? (activeIndex + delta + itemCount) % itemCount
				: Math.min(Math.max(activeIndex + delta, 0), itemCount - 1)
		} else if (event.key === 'Home') {
			nextIndex = 0
		} else if (event.key === 'End') {
			nextIndex = itemCount - 1
		} else {
			return
		}

		// We own these keys in the tablist: always block native scroll / signal
		// `Lightbox.Content`'s handler to defer (single navigation authority).
		event.preventDefault()

		// A user scroll/fling is in flight: disregard entirely. This also skips
		// the focus rove, so focus can't drift away from the active thumbnail
		// while the scroll settles (the "jump by many" bug).
		if (ctx.navigationLockedRef.current || itemCount === 0) return

		// Navigate relative to the *active* index (the source of truth), not the
		// currently-focused tab: a swipe moves `activeIndex` without moving focus.
		// Inside ThumbnailStrip, reuse its scrub path so arrow keys match
		// pointer motion.
		if (nextIndex === activeIndex) return
		if (thumbnailStrip) {
			thumbnailStrip.selectIndex(nextIndex, { source: 'thumbnail' })
		} else {
			ctx.setActiveIndex(nextIndex, 'thumbnail')
		}

		// A strip positions its own track, and its `overflow: clip` makes the
		// nearest scroller an ancestor (Slides, when docked inside it) that a
		// default focus scroll would pan.
		getThumb(nextIndex)?.focus({ preventScroll: !!thumbnailStrip })
	}

	return (
		<LightboxThumbnailGroupContext value={{ registerThumb, getThumb }}>
			<div
				role="tablist"
				{...{ [LightboxThumbnailGroupDataAttributes.thumbnailGroup]: '' }}
				{...rest}
				ref={(el) => props.ref?.(el)}
				data-focus-within={focusWithin() ? '' : undefined}
				onKeyDown={handleKeyDown}
				onFocusIn={(e) => {
					fire(props.onFocusIn, e)
					setFocusWithin(true)
				}}
				onFocusOut={(e) => {
					fire(props.onFocusOut, e)
					if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
						setFocusWithin(false)
					}
				}}
			/>
		</LightboxThumbnailGroupContext>
	)
}

/** Invoke a user handler that may be a function or a `[handler, data]` tuple. */
function fire<E extends Event>(handler: unknown, event: E): void {
	if (typeof handler === 'function') handler(event)
	else if (Array.isArray(handler) && typeof handler[0] === 'function')
		handler[0](handler[1], event)
}
