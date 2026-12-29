// Ported from vercel-labs/ui apps/docs/app/sink/tiles/studio.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports are official.
import {
	createChange,
	createMove,
	createRovingFocus,
	css,
	definePrimitive,
	live,
	spatialMove,
	type MoveDraft,
	type MovePoint,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

const SLIDE = { w: 246, h: 138 }
const LAYERS: Record<
	string,
	{ label: string; w: number; h: number; locked?: boolean }
> = {
	title: { label: 'Title, Q4 revenue', w: 116, h: 24 },
	chart: { label: 'Bar chart', w: 96, h: 62 },
	callout: { label: 'Callout, up 18 percent', w: 78, h: 24 },
	stripe: { label: 'Brand stripe, locked', w: 44, h: 16, locked: true },
}

type SlideState = {
	positions: Record<string, MovePoint>
	selected: string[]
	focused: string | null
	moving: MoveDraft | null
}

const groupBox = (state: SlideState) => {
	if (!state.selected.length) {
		return null
	}
	const boxes = state.selected.map((key) => {
		const at = state.positions[key]
		const drag = state.moving?.keys.includes(key)
		const x = at.x + (drag ? state.moving!.dx : 0)
		const y = at.y + (drag ? state.moving!.dy : 0)
		return { x, y, r: x + LAYERS[key].w, b: y + LAYERS[key].h }
	})
	const x = Math.min(...boxes.map((box) => box.x))
	const y = Math.min(...boxes.map((box) => box.y))
	return {
		x,
		y,
		w: Math.max(...boxes.map((box) => box.r)) - x,
		h: Math.max(...boxes.map((box) => box.b)) - y,
	}
}

const slide = definePrimitive({
	name: 'st-slide',
	state: (): SlideState => ({
		positions: {
			title: { x: 16, y: 14 },
			chart: { x: 16, y: 54 },
			callout: { x: 124, y: 70 },
			stripe: { x: 186, y: 16 },
		},
		selected: ['chart', 'callout'],
		focused: null,
		moving: null,
	}),
	live: ['moving'],
	api: (context) => {
		const { store } = context
		const change = createChange(context)
		const move = createMove(context, {
			key: 'positions',
			draft: 'moving',
			set: (value, details) => change('positions', value, details),
			group: (key) =>
				store.get().selected.includes(key) ? store.get().selected : [key],
			step: () => 2,
			bounds: (key) => ({
				minX: 0,
				minY: 0,
				maxX: SLIDE.w - LAYERS[key].w,
				maxY: SLIDE.h - LAYERS[key].h,
			}),
			disabled: (key) => !!LAYERS[key].locked,
			label: (key) => LAYERS[key].label,
			message: ({ keys, label, at }) =>
				keys.length > 1
					? `Moved ${keys.length} layers.`
					: `${label} is at ${at.x}, ${at.y}.`,
		})
		return {
			move,
			roving: createRovingFocus<SlideState, { value: string }>(context, {
				slot: 'layer',
				key: 'focused',
				move: spatialMove(),
			}),
			select(key: string, add: boolean) {
				if (LAYERS[key].locked) {
					return
				}
				const { selected } = store.get()
				if (add) {
					store.set({
						selected: selected.includes(key)
							? selected.filter((other) => other !== key)
							: [...selected, key],
					})
				} else if (!selected.includes(key)) {
					store.set({ selected: [key] })
				}
			},
			clear: () => store.set({ selected: [] }),
		}
	},
	slots: (slot) => ({
		root: slot<object, { selected: string[] }>({
			state: (state) => ({ selected: state.selected }),
		}),
		board: slot({
			attrs: () => ({
				role: 'listbox',
				'aria-multiselectable': 'true',
				'aria-roledescription': 'slide',
				style: css({ position: 'relative' }),
			}),
			on: {
				pointerdown: (event, { el, api }) => {
					if (event.target === el) {
						api.clear()
					}
				},
				keydown: (event, { api }) => {
					if (event.key === 'Escape') {
						api.clear()
					}
				},
			},
		}),
		layer: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, part) => {
				const at = state.positions[part.key]
				const layer = LAYERS[part.key]
				return {
					role: 'option',
					'aria-label': layer.label,
					'aria-selected': String(state.selected.includes(part.key)),
					'aria-disabled': layer.locked ? 'true' : undefined,
					'aria-keyshortcuts':
						'Space Shift+Space Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight',
					tabindex: part.api.roving.tabIndex(state, part),
					style: css({
						position: 'absolute',
						left: `${at.x}px`,
						top: `${at.y}px`,
						width: `${layer.w}px`,
						height: `${layer.h}px`,
						'touch-action': 'none',
					}),
				}
			},
			live: live((state, { api, key }) => ({
				'data-dragging': api.move.dragging(state, key) ? '' : undefined,
				style: api.move.style(state, key),
			})),
			on: {
				keydown: (event, { el, api, key }) => {
					if (event.key === ' ') {
						event.preventDefault()
						return api.select(key, true)
					}
					if (!api.move.keydown(event, key)) {
						api.roving.keydown(event, el!)
					}
				},
				pointerdown: (event, { el, api, key }) => {
					api.select(key, event.shiftKey)
					api.move.pointerdown(event, key, el!)
				},
			},
			bind: (el, part) => part.api.roving.bind(el, part),
		}),
		bounds: slot({
			attrs: (state) => {
				const box = groupBox(state)
				return {
					'aria-hidden': 'true',
					style: box
						? css({
								left: `${box.x}px`,
								top: `${box.y}px`,
								width: `${box.w}px`,
								height: `${box.h}px`,
							})
						: css({ display: 'none' }),
				}
			},
			live: live((state: SlideState) => {
				const box = groupBox(state)
				if (!box) {
					return { style: css({ display: 'none' }) }
				}
				return {
					style: css({
						left: `${box.x}px`,
						top: `${box.y}px`,
						width: `${box.w}px`,
						height: `${box.h}px`,
					}),
				}
			}),
		}),
		readout: slot({
			attrs: (state) => {
				const box = groupBox(state)
				return {
					'data-x': box ? String(Math.round(box.x)) : '–',
					'data-y': box ? String(Math.round(box.y)) : '–',
				}
			},
			live: live((state: SlideState) => {
				const box = groupBox(state)
				return {
					'data-x': box ? String(Math.round(box.x)) : '–',
					'data-y': box ? String(Math.round(box.y)) : '–',
				}
			}),
		}),
	}),
})

export const SlideParts = createParts(slide, {
	root: 'div',
	board: 'div',
	layer: 'div',
	bounds: 'div',
	readout: 'span',
})
