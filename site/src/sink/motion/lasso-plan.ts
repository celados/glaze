// Ported from vercel-labs/ui apps/docs/app/sink/tiles/motion.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports (and icons in demo data) are Glaze's.
import {
	createChange,
	createLasso,
	createSelection,
	css,
	definePrimitive,
	live,
	type LassoDraft,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

export const PINS: Record<string, { name: string; x: number; y: number }> = {
	lumen: { name: 'Café Lumen', x: 18, y: 28 },
	copper: { name: 'Copper Kettle', x: 40, y: 18 },
	dock: { name: 'Dockside Roasters', x: 66, y: 34 },
	fig: { name: 'Fig & Bean', x: 30, y: 62 },
	north: { name: 'North Pour', x: 56, y: 70 },
	owl: { name: 'Night Owl Espresso', x: 82, y: 60 },
}

const pinMap = definePrimitive({
	name: 'mo-pin-map',
	state: () => ({
		selected: ['dock'] as string[],
		lasso: null as LassoDraft | null,
	}),
	live: ['lasso'],
	api: (context) => {
		const change = createChange(context)
		const lasso = createLasso(context, {
			slot: 'pin',
			draft: 'lasso',
			selected: () => context.store.get().selected,
			set: (keys, details) => change('selected', keys, details),
			message: (count) => `${count} ${count === 1 ? 'pin' : 'pins'} selected`,
		})
		const selection = createSelection(context, {
			key: 'selected',
			set: (value, details) => change('selected', value, details),
			order: () => Object.keys(PINS),
			multiple: () => true,
		})
		return { lasso, selection }
	},
	slots: (slot) => ({
		root: slot({
			state: (state) => ({ count: state.selected.length }),
			attrs: () => ({ role: 'group', 'aria-label': 'Coffee map' }),
			on: {
				pointerdown: (event, { el, api }) => {
					if (el && event.target === el) {
						api.lasso.pointerdown(event, el)
					}
				},
			},
		}),
		pin: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, { key }) => ({
				type: 'button',
				'aria-label': PINS[key].name,
				'aria-pressed': String(state.selected.includes(key)),
				'data-selected': state.selected.includes(key) ? '' : undefined,
				style: css({ left: `${PINS[key].x}%`, top: `${PINS[key].y}%` }),
			}),
			live: live((state, { api, key }) => ({
				'data-lassoed': api.lasso.touches(state, key) ? '' : undefined,
			})),
			on: {
				click: (event, { api, key }) => {
					const why = { reason: 'item-press', event }
					if (event.shiftKey || event.metaKey || event.ctrlKey) {
						api.selection.toggle(key, why)
					} else {
						api.selection.choose(key, why)
					}
				},
			},
		}),
		rect: slot({
			attrs: () => ({ 'aria-hidden': 'true' }),
			live: live((state, { api }) => ({ style: api.lasso.style(state) })),
		}),
	}),
})

export const PinParts = createParts(pinMap, {
	root: 'div',
	pin: 'button',
	rect: 'div',
})
