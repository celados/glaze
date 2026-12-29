// Ported from vercel-labs/ui apps/docs/app/sink/tiles/language.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports are Glaze's.
import { createRovingFocus, definePrimitive, spatialMove } from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

export const KEY_ROWS = ['QWERTZUIOP', 'ASDFGHJKLÖ', 'YXCVBNM']

const keyboard = definePrimitive({
	name: 'lg-keyboard',
	state: () => ({ focused: null as string | null, typed: 'Grüß' }),
	api: (context) => {
		const roving = createRovingFocus(context, {
			slot: 'key',
			key: 'focused',
			move: spatialMove(),
		})
		return {
			roving,
			press(key: string) {
				const { typed } = context.store.get()
				if (key === 'back') {
					context.store.set({ typed: typed.slice(0, -1) })
				} else {
					context.store.set({
						typed: (typed.length >= 12 ? '' : typed) + key.toLowerCase(),
					})
				}
			},
		}
	},
	slots: (slot) => ({
		root: slot<object, { typed: string }>({
			state: (state) => ({ typed: state.typed }),
		}),
		board: slot({ attrs: () => ({ role: 'group' }) }),
		key: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, part) => ({
				type: 'button',
				tabindex: part.api.roving.tabIndex(state, part),
			}),
			press: ({ api, key }) => api.press(key),
			on: {
				keydown: (event, { el, api }) => {
					if (el) {
						api.roving.keydown(event, el)
					}
				},
			},
			bind: (el, part) => part.api.roving.bind(el, part),
		}),
	}),
})

export const {
	Root: KeysRoot,
	Board: KeysBoard,
	Key,
} = createParts(keyboard, { root: 'div', board: 'div', key: 'button' })
