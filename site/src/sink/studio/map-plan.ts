// Ported from vercel-labs/ui apps/docs/app/sink/tiles/studio.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports are official.
import { createViewport, css, definePrimitive, live } from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

import { reduced } from './helpers'

type Sight = {
	key: string
	name: string
	kind: 'temple' | 'market' | 'nature' | 'street'
	x: number
	y: number
}

export const SIGHTS: Sight[] = [
	{ key: 'bamboo', name: 'Bamboo Grove', kind: 'nature', x: 92, y: 318 },
	{ key: 'kinkaku', name: 'Kinkaku-ji', kind: 'temple', x: 352, y: 96 },
	{ key: 'nijo', name: 'Nijō Castle', kind: 'temple', x: 452, y: 282 },
	{ key: 'nishiki', name: 'Nishiki Market', kind: 'market', x: 554, y: 346 },
	{ key: 'gion', name: 'Gion', kind: 'street', x: 716, y: 384 },
	{ key: 'kiyomizu', name: 'Kiyomizu-dera', kind: 'temple', x: 742, y: 460 },
	{ key: 'path', name: 'Philosopher’s Path', kind: 'nature', x: 792, y: 196 },
	{ key: 'inari', name: 'Fushimi Inari', kind: 'temple', x: 676, y: 618 },
]

const boundsOf = (keys: string[]) => {
	const points = SIGHTS.filter((sight) => keys.includes(sight.key))
	return {
		left: Math.min(...points.map((p) => p.x)),
		top: Math.min(...points.map((p) => p.y)),
		right: Math.max(...points.map((p) => p.x)),
		bottom: Math.max(...points.map((p) => p.y)),
	}
}

const sightMap = definePrimitive({
	name: 'st-map',
	state: () => ({
		viewport: { x: 0, y: 0, zoom: 1 },
		selected: ['gion', 'kiyomizu'] as string[],
	}),
	live: ['viewport'],
	api: (context) => {
		const { store } = context
		const viewport = createViewport(context, {
			key: 'viewport',
			surface: () => context.element('frame'),
			minZoom: () => 0.3,
			maxZoom: () => 2.5,
			message: (zoom) => `Map at ${Math.round(zoom * 100)} percent`,
		})
		let glideTimer: ReturnType<typeof setTimeout> | undefined
		context.onDestroy(() => clearTimeout(glideTimer))
		// Button moves ease into place; drags and the wheel follow the hand directly.
		const glide = () => {
			const frame = context.element('frame')
			if (!frame || reduced()) {
				return
			}
			frame.setAttribute('data-glide', '')
			clearTimeout(glideTimer)
			glideTimer = setTimeout(() => frame.removeAttribute('data-glide'), 480)
		}
		const fitAll = (animate = true) => {
			if (animate) {
				glide()
			}
			viewport.fit(boundsOf(SIGHTS.map((sight) => sight.key)), {
				padding: 64,
				maxZoom: 1,
			})
		}
		const api = {
			viewport,
			fitAll,
			fitSelection() {
				const { selected } = store.get()
				if (!selected.length) {
					return
				}
				glide()
				viewport.fit(boundsOf(selected), { padding: 88, maxZoom: 1.6 })
			},
			act(action: string) {
				if (action === 'fit') {
					fitAll()
				} else if (action === 'selection') {
					api.fitSelection()
				} else {
					glide()
					viewport.zoomBy(action === 'in' ? 1.25 : 0.8)
				}
			},
			toggle(key: string) {
				const { selected } = store.get()
				store.set({
					selected: selected.includes(key)
						? selected.filter((other) => other !== key)
						: [...selected, key],
				})
			},
			clear: () => store.set({ selected: [] }),
			keydown(event: KeyboardEvent, onFrame: boolean) {
				const pans: Record<string, [number, number]> = {
					ArrowLeft: [60, 0],
					ArrowRight: [-60, 0],
					ArrowUp: [0, 60],
					ArrowDown: [0, -60],
				}
				if (event.shiftKey && event.code === 'Digit1') {
					fitAll()
				} else if (event.shiftKey && event.code === 'Digit2') {
					api.fitSelection()
				} else if (event.key === 'Escape' && store.get().selected.length) {
					api.clear()
				} else if (onFrame && pans[event.key]) {
					viewport.panBy(...pans[event.key])
				} else if (onFrame && viewport.keydown(event)) {
					return
				} else {
					return
				}
				event.preventDefault()
			},
		}
		return api
	},
	slots: (slot) => ({
		root: slot<object, { selected: string[] }>({
			state: (state) => ({ selected: state.selected }),
		}),
		frame: slot({
			attrs: () => ({
				tabindex: '0',
				role: 'application',
				'aria-roledescription': 'map',
				'aria-keyshortcuts': 'Shift+1 Shift+2 + - 0',
				style: css({
					position: 'relative',
					overflow: 'clip',
					'touch-action': 'none',
				}),
			}),
			live: live((state) => ({
				'data-far': state.viewport.zoom < 0.45 ? '' : undefined,
			})),
			on: {
				wheel: (event, { el, api }) => {
					// Plain wheel scrolls the page past the tile until the map has focus.
					if (
						event.ctrlKey ||
						event.metaKey ||
						el?.contains(document.activeElement)
					) {
						api.viewport.wheel(event)
					}
				},
				pointerdown: (event, { api }) => {
					if (!(event.target as Element).closest('button')) {
						api.viewport.pointerdown(event)
					}
				},
				keydown: (event, { el, api }) =>
					api.keydown(event, event.target === el),
			},
			bind: (el, { api }) => {
				let width = 0
				const frame = requestAnimationFrame(() => api.fitAll(false))
				const observer = new ResizeObserver(() => {
					if (width && Math.abs(el.clientWidth - width) > 1) {
						api.fitAll(false)
					}
					width = el.clientWidth
				})
				observer.observe(el)
				return () => {
					cancelAnimationFrame(frame)
					observer.disconnect()
				}
			},
		}),
		world: slot({
			attrs: () => ({
				style: css({ position: 'absolute', left: '0', top: '0' }),
			}),
			live: live((state, { api }) => ({ style: api.viewport.style(state) })),
		}),
		sight: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, { key }) => ({
				type: 'button',
				'aria-pressed': String(state.selected.includes(key)),
			}),
			press: ({ api, key }) => api.toggle(key),
			on: {
				focus: (_event, { el, api }) => {
					if (el) {
						api.viewport.reveal(api.viewport.rectOf(el), { padding: 56 })
					}
				},
			},
		}),
		action: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, { key }) => ({
				type: 'button',
				disabled:
					key === 'selection' && !state.selected.length ? '' : undefined,
			}),
			press: ({ api, key }) => api.act(key),
		}),
		zoom: slot({
			live: live((state) => ({
				'data-zoom': `${Math.round(state.viewport.zoom * 100)}%`,
			})),
		}),
	}),
})

export const MapParts = createParts(sightMap, {
	root: 'div',
	frame: 'div',
	world: 'div',
	sight: 'button',
	action: 'button',
	zoom: 'span',
})
