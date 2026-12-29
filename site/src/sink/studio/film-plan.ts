// Ported from vercel-labs/ui apps/docs/app/sink/tiles/studio.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports are official.
import {
	createVirtualizer,
	css,
	definePrimitive,
	type VirtualItem,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

import { reduced } from './helpers'

const FRAME_W = 66
export const DAYS = 365
export const LATEST = 306
export const frameDate = new Intl.DateTimeFormat('en-US', {
	month: 'short',
	day: 'numeric',
	timeZone: 'UTC',
})

/** A small deterministic landscape per day: winter blues into spring greens, summer gold, autumn rust. */
export function frameLook(index: number) {
	const random = (seed: number) => {
		const noise = Math.sin(index * 12.9898 + seed * 78.233) * 43758.5453
		return noise - Math.floor(noise)
	}
	const ground =
		[215, 135, 95, 45][Math.floor(((index + 20) % 365) / 91.25)] +
		random(1) * 24
	const dusk = random(2) > 0.72
	const sky = dusk ? 40 + random(3) * 30 : 225 + random(3) * 25
	const light = 0.62 + random(4) * 0.22
	const horizon = 42 + random(5) * 30
	const sun = random(6) > 0.4
	return {
		background: [
			sun
				? `radial-gradient(circle at ${18 + random(7) * 64}% ${horizon - 14}%, oklch(0.97 0.07 85 / 0.9) 0 6%, transparent 8%)`
				: 'linear-gradient(transparent, transparent)',
			`linear-gradient(to bottom, oklch(${light} ${dusk ? 0.1 : 0.07} ${sky}) 0, oklch(${light + 0.08} 0.05 ${sky + 10}) ${horizon}%, oklch(${light - 0.26} 0.09 ${ground}) ${horizon}% 100%)`,
		].join(','),
	}
}

const filmStrip = definePrimitive({
	name: 'st-strip',
	state: () => ({ items: [] as VirtualItem[], size: 0 }),
	api: (context) => {
		const virtual = createVirtualizer({
			count: () => DAYS,
			estimate: () => FRAME_W,
			horizontal: true,
			overscan: 3,
		})
		context.onDestroy(
			virtual.subscribe(() =>
				context.store.set({ items: virtual.items(), size: virtual.size() }),
			),
		)
		return {
			virtual,
			act(action: string) {
				const el = context.element('reel')
				const behavior = reduced() ? 'auto' : 'smooth'
				if (action === 'latest') {
					virtual.scrollToIndex(LATEST, { align: 'center', behavior })
				} else {
					el?.scrollBy({
						left: (action === 'next' ? 1 : -1) * el.clientWidth * 0.8,
						behavior,
					})
				}
			},
			keydown(event: KeyboardEvent, el: HTMLElement) {
				const by: Record<string, number> = {
					ArrowRight: FRAME_W,
					ArrowLeft: -FRAME_W,
					PageDown: el.clientWidth,
					PageUp: -el.clientWidth,
				}
				if (event.key in by) {
					el.scrollBy({ left: by[event.key] })
				} else if (event.key === 'Home') {
					el.scrollTo({ left: 0 })
				} else if (event.key === 'End') {
					el.scrollTo({ left: el.scrollWidth })
				} else {
					return
				}
				event.preventDefault()
			},
		}
	},
	slots: (slot) => ({
		root: slot<object, { items: VirtualItem[] }>({
			state: (state) => ({ items: state.items }),
		}),
		nav: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: () => ({ type: 'button' }),
			press: ({ api, key }) => api.act(key),
		}),
		reel: slot({
			attrs: () => ({
				tabindex: '0',
				role: 'region',
				// Arrows, Page Up/Down, Home and End scroll it: no scrollbar.
				style: css({ overflow: 'auto hidden', scrollbarWidth: 'none' }),
			}),
			on: { keydown: (event, { el, api }) => api.keydown(event, el!) },
			bind: (el, { api }) => {
				const disconnect = api.virtual.connect(el)
				const frame = requestAnimationFrame(() =>
					api.virtual.scrollToIndex(LATEST, { align: 'center' }),
				)
				return () => {
					cancelAnimationFrame(frame)
					disconnect()
				}
			},
		}),
		body: slot({
			attrs: (state) => ({
				role: 'list',
				style: css({
					position: 'relative',
					width: `${state.size}px`,
					height: '100%',
				}),
			}),
		}),
		frame: slot<{ value: string; start: number }>({
			props: { value: 'string', start: 'number' },
			attrs: (_state, { props }) => ({
				role: 'listitem',
				style: css({
					position: 'absolute',
					top: '0',
					bottom: '0',
					left: '0',
					width: `${FRAME_W}px`,
					transform: `translateX(${props.start}px)`,
				}),
			}),
		}),
	}),
})

export const StripParts = createParts(filmStrip, {
	root: 'div',
	nav: 'button',
	reel: 'div',
	body: 'div',
	frame: 'div',
})
