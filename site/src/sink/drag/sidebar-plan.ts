// Ported from vercel-labs/ui apps/docs/app/sink/tiles/drag.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports and exports are Glaze's.
import { bindDrag, definePrimitive, dragThreshold } from '@ui-sdk/core'
import { clamp, scrubTo } from '@ui-sdk/core/number'
import { createParts } from '@ui-sdk/solid/primitive'

type SidebarState = {
	width: number
	opened: number
	draft: number | null
	landing: number | null
	room: number
}

const sidebarLimits = (room: number) =>
	room < 440
		? { min: 112, max: clamp(room - 132, 128, 190) }
		: { min: 168, max: clamp(room - 236, 200, 300) }

const widthAt = (pointer: number, { min, max }: { min: number; max: number }) =>
	pointer >= min
		? {
				value: Math.min(max, Math.round(pointer)),
				point: undefined as number | undefined,
			}
		: scrubTo(
				pointer,
				{
					min: 0,
					max: min,
					step: 1,
					snap: { points: [0, min], threshold: min / 2 },
				},
				{ ease: true },
			)

const sidebar = definePrimitive({
	name: 'dg-sidebar',
	state: (): SidebarState => ({
		width: 216,
		opened: 216,
		draft: null,
		landing: null,
		room: 560,
	}),
	api: (context) => {
		const { store } = context
		const limits = () => sidebarLimits(store.get().room)
		const resize = (width: number) =>
			store.set(width ? { width, opened: width } : { width: 0 })
		let stop: (() => void) | undefined
		context.onDestroy(() => stop?.())
		return {
			toggle() {
				const { width, opened } = store.get()
				resize(width ? 0 : opened)
			},
			pointerdown(event: PointerEvent, el: HTMLElement) {
				const root = context.element('root')
				if (event.button !== 0 || !root) {
					return
				}
				stop?.()
				const left = root.getBoundingClientRect().left + root.clientLeft
				// Where on the handle it was grabbed, so the edge doesn't jump to the pointer.
				const grab = event.clientX - left - store.get().width
				stop = bindDrag(el, event, {
					threshold: dragThreshold,
					cancelOnEscape: true,
					onMove: ({ x }) => {
						const { value, point } = widthAt(x - left - grab, limits())
						store.set({ draft: value, landing: point ?? null })
					},
					onEnd: (_end, canceled) => {
						const { draft, landing } = store.get()
						stop = undefined
						store.set({ draft: null, landing: null })
						if (!canceled && draft !== null) {
							resize(Math.round(landing ?? draft))
						}
					},
				})
			},
			keydown(event: KeyboardEvent) {
				const { width, opened } = store.get()
				const { min, max } = limits()
				const step = event.shiftKey ? 48 : 16
				const next =
					event.key === 'Enter'
						? width
							? 0
							: opened
						: event.key === 'ArrowLeft'
							? width - step < min
								? 0
								: width - step
							: event.key === 'ArrowRight'
								? width
									? Math.min(max, width + step)
									: min
								: event.key === 'Home'
									? 0
									: event.key === 'End'
										? max
										: undefined
				if (next === undefined) {
					return
				}
				event.preventDefault()
				resize(next)
			},
		}
	},
	slots: (slot) => ({
		root: slot({
			state: (state) => ({
				shown: Math.round(state.draft ?? state.width),
				committed: state.width,
				landing: state.landing,
				dragging: state.draft !== null,
				min: sidebarLimits(state.room).min,
			}),
			attrs: (state) => {
				const shown = state.draft ?? state.width
				return {
					style: `--dg-side:${shown}px;--dg-side-min:${sidebarLimits(state.room).min}px`,
					'data-collapsed': shown === 0 ? '' : undefined,
					'data-dragging': state.draft !== null ? '' : undefined,
					'data-landing':
						state.landing === null
							? undefined
							: state.landing
								? 'open'
								: 'collapsed',
				}
			},
			bind: (el, part) => {
				let first = true
				const write = () => {
					const room = el.clientWidth
					if (!room) {
						return
					}
					const { min, max } = sidebarLimits(room)
					const { width, opened } = part.store.get()
					// A phone gets a narrower sidebar to start with, so the note still reads.
					const start = first && room < 440 ? min + 28 : width
					const reopen = first && start ? start : opened
					first = false
					part.store.set({
						room,
						width: start ? clamp(start, min, max) : 0,
						opened: clamp(reopen, min, max),
					})
				}
				const observer = new ResizeObserver(write)
				observer.observe(el)
				write()
				return () => observer.disconnect()
			},
		}),
		divider: slot({
			attrs: (state) => {
				const { min, max } = sidebarLimits(state.room)
				const width = Math.round(state.draft ?? state.width)
				return {
					role: 'separator',
					tabindex: '0',
					'aria-label': 'Resize sidebar',
					'aria-orientation': 'vertical',
					'aria-valuenow': String(width),
					'aria-valuemin': '0',
					'aria-valuemax': String(max),
					'aria-valuetext': width ? `${width} pixels` : 'Collapsed',
					'aria-keyshortcuts': 'Enter ArrowLeft ArrowRight',
					'data-edge':
						width === 0
							? 'closed'
							: width >= max
								? 'max'
								: width <= min
									? 'min'
									: undefined,
					style: 'touch-action:none',
				}
			},
			on: {
				pointerdown: (event, { el, api }) => api.pointerdown(event, el!),
				keydown: (event, { api }) => api.keydown(event),
			},
		}),
		toggle: slot({
			attrs: (state) => ({
				type: 'button',
				'aria-label': state.width ? 'Hide sidebar' : 'Show sidebar',
				'aria-expanded': String(state.width > 0),
			}),
			press: ({ api }) => api.toggle(),
		}),
	}),
})

export const SidebarParts = createParts(sidebar, {
	root: 'div',
	divider: 'div',
	toggle: 'button',
})
