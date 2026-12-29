// Ported from vercel-labs/ui apps/docs/app/sink/tiles/drag.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports and exports are Glaze's.
import {
	createChange,
	createLasso,
	definePrimitive,
	live,
	type LassoDraft,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

type PhotosState = { selected: string[]; lasso: LassoDraft | null }

export const PHOTOS = ['Dunes', 'Fjord', 'Lagoon', 'Glacier', 'Mesa', 'Aurora']
export const LOCKED = ['Lagoon', 'Mesa']

const photos = definePrimitive({
	name: 'dg-photos',
	state: (): PhotosState => ({ selected: ['Fjord'], lasso: null }),
	live: ['lasso'],
	api: (context) => {
		const change = createChange(context)
		return {
			lasso: createLasso<PhotosState>(context, {
				slot: 'photo',
				draft: 'lasso',
				selected: () => context.store.get().selected,
				set: (keys, details) => change('selected', keys, details),
				selectable: (key) => !LOCKED.includes(key),
				message: (count) =>
					`${count} ${count === 1 ? 'photo' : 'photos'} selected`,
			}),
			clear: () => context.store.set({ selected: [] }),
		}
	},
	slots: (slot) => ({
		root: slot({
			state: (state) => ({ count: state.selected.length }),
			attrs: () => ({
				role: 'group',
				'aria-label': 'Photos',
				style: 'touch-action:none',
			}),
			on: {
				pointerdown: (event, { el, api }) =>
					event.target === el && api.lasso.pointerdown(event, el!),
			},
		}),
		photo: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, { key }) => {
				const selected = state.selected.includes(key)
				return {
					role: 'img',
					'aria-label': `${key}${LOCKED.includes(key) ? ', locked' : ''}${selected ? ', selected' : ''}`,
					'data-selected': selected ? '' : undefined,
					'data-locked': LOCKED.includes(key) ? '' : undefined,
					'data-photo': key.toLowerCase(),
				}
			},
			live: live((state, { key, api }) => ({
				'data-lassoed': api.lasso.touches(state, key) ? '' : undefined,
			})),
		}),
		rect: slot({
			attrs: () => ({ 'aria-hidden': 'true' }),
			live: live((state, { api }) => ({ style: api.lasso.style(state) })),
		}),
		clear: slot({
			attrs: (state) => ({
				type: 'button',
				'data-shown': state.selected.length ? '' : undefined,
			}),
			press: ({ api }) => api.clear(),
		}),
	}),
})

export const PhotoParts = createParts(photos, {
	root: 'div',
	photo: 'div',
	rect: 'div',
	clear: 'button',
})
