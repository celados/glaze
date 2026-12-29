// Ported from vercel-labs/ui apps/docs/app/sink/tiles/motion.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports (and icons in demo data) are Glaze's.
import {
	IconBadgeCheck,
	IconImage,
	IconPalette,
	IconPencilLine,
} from '@celados/glaze/icons'
import {
	createChange,
	createReorder,
	createRovingFocus,
	definePrimitive,
	type ReorderDraft,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

export const POSTER: Record<string, { name: string; icon: typeof IconImage }> =
	{
		headline: { name: 'Sale headline', icon: IconPencilLine },
		shot: { name: 'Product shot', icon: IconImage },
		badge: { name: 'Price badge', icon: IconBadgeCheck },
		fill: { name: 'Gradient fill', icon: IconPalette },
	}

const layerList = definePrimitive({
	name: 'mo-layer-list',
	state: () => ({
		order: Object.keys(POSTER),
		moving: null as ReorderDraft | null,
		focused: null as string | null,
	}),
	api: (context) => {
		const change = createChange(context)
		const reorder = createReorder(context, {
			slot: 'item',
			key: 'order',
			draft: 'moving',
			set: (value, details) => change('order', value, details),
			label: (key) => POSTER[key]?.name,
		})
		const roving = createRovingFocus(context, { slot: 'item', key: 'focused' })
		return { reorder, roving }
	},
	slots: (slot) => ({
		root: slot({
			state: (state, { api }) => ({ order: api.reorder.order(state) }),
			attrs: () => ({
				role: 'listbox',
				'aria-label': 'Poster layers',
				'aria-roledescription': 'sortable list',
			}),
		}),
		item: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, part) => ({
				role: 'option',
				'aria-roledescription': 'sortable layer',
				'aria-selected': String(part.api.reorder.moving(state, part.key)),
				tabindex: part.api.roving.tabIndex(state, part),
				'data-flip': part.key,
				'data-grabbed': part.api.reorder.dragging(state, part.key)
					? ''
					: undefined,
				'data-moving': part.api.reorder.moving(state, part.key)
					? ''
					: undefined,
			}),
			on: {
				keydown: (event, { el, api, key }) => {
					if (!api.reorder.keydown(event, key) && el) {
						api.roving.keydown(event, el)
					}
				},
				pointerdown: (event, { api, key }) =>
					api.reorder.pointerdown(event, key),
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

export const LayerParts = createParts(layerList, { root: 'ul', item: 'li' })
