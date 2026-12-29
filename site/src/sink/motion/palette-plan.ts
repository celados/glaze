// Ported from vercel-labs/ui apps/docs/app/sink/tiles/motion.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports (and icons in demo data) are Glaze's.
import {
	createChange,
	createReorder,
	createRovingFocus,
	createSelection,
	css,
	definePrimitive,
	type ReorderDraft,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

const SWATCHES: Record<string, string> = {
	terracotta: 'oklch(0.62 0.14 40)',
	sand: 'oklch(0.86 0.06 85)',
	olive: 'oklch(0.6 0.09 120)',
	pine: 'oklch(0.42 0.07 160)',
	lagoon: 'oklch(0.66 0.1 200)',
	denim: 'oklch(0.48 0.1 255)',
	charcoal: 'oklch(0.3 0.01 260)',
	blush: 'oklch(0.82 0.07 20)',
}

const swatchGrid = definePrimitive({
	name: 'mo-swatch-grid',
	state: () => ({
		order: Object.keys(SWATCHES),
		moving: null as ReorderDraft | null,
		selected: ['olive', 'lagoon'] as string[],
		focused: null as string | null,
	}),
	api: (context) => {
		const change = createChange(context)
		const selection = createSelection(context, {
			key: 'selected',
			set: (value, details) => change('selected', value, details),
			order: () => context.store.get().order,
			multiple: () => true,
		})
		const reorder = createReorder(context, {
			slot: 'swatch',
			key: 'order',
			draft: 'moving',
			orientation: () => 'grid',
			preview: true,
			createAutoScroll: false,
			group: (key) => {
				const { selected } = context.store.get()
				return selected.includes(key) ? selected : [key]
			},
			set: (value, details) => change('order', value, details),
			label: (key) => key,
		})
		const roving = createRovingFocus(context, {
			slot: 'swatch',
			key: 'focused',
			orientation: () => 'horizontal',
		})
		return {
			selection,
			reorder,
			roving,
			press(event: PointerEvent, key: string) {
				const why = { reason: 'item-press', event }
				if (event.shiftKey) {
					selection.extend(key, { ...why, from: context.store.get().focused })
				} else if (event.metaKey || event.ctrlKey) {
					selection.toggle(key, why)
				} else if (!selection.isSelected(key)) {
					selection.choose(key, why)
				}
			},
		}
	},
	slots: (slot) => ({
		root: slot({
			state: (state, { api }) => ({
				order: api.reorder.order(state),
				count: state.selected.length,
			}),
			attrs: () => ({
				role: 'listbox',
				'aria-label': 'Brand palette',
				'aria-multiselectable': 'true',
				'aria-roledescription': 'sortable grid',
			}),
		}),
		swatch: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, part) => ({
				role: 'option',
				'aria-label': part.key,
				'aria-selected': String(state.selected.includes(part.key)),
				tabindex: part.api.roving.tabIndex(state, part),
				'data-flip': part.key,
				'data-selected': state.selected.includes(part.key) ? '' : undefined,
				'data-moving': part.api.reorder.moving(state, part.key)
					? ''
					: undefined,
				style: css({ 'background-color': SWATCHES[part.key] }),
			}),
			on: {
				keydown: (event, { el, api, key }) => {
					if (api.reorder.keydown(event, key) || !el) {
						return
					}
					if (event.key === 'Escape') {
						return api.selection.choose(key, {
							reason: 'list-navigation',
							event,
						})
					}
					const moved = api.roving.keydown(event, el)
					if (moved?.shift) {
						api.selection.extend(moved.key, {
							from: moved.from,
							reason: 'list-navigation',
							event,
						})
					}
				},
				pointerdown: (event, { api, key }) => {
					if (event.button !== 0) {
						return
					}
					api.press(event, key)
					api.reorder.pointerdown(event, key)
				},
			},
			bind: (el, part) => {
				const cleanups = [
					part.api.roving.bind(el, part),
					part.api.reorder.bind(el, part),
				]
				return () => cleanups.forEach((cleanup) => cleanup())
			},
		}),
	}),
})

export const SwatchParts = createParts(swatchGrid, {
	root: 'div',
	swatch: 'div',
})
