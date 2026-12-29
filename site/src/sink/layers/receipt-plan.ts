// Ported from vercel-labs/ui apps/docs/app/sink/tiles/layers.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports are Glaze's.
import {
	bindPanel,
	definePrimitive,
	hiddenAttrs,
	openAttrs,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

const receipt = definePrimitive({
	name: 'ly-receipt',
	options: { defaultOpen: 'boolean' },
	state: (options: { defaultOpen?: boolean }) => ({
		open: options.defaultOpen ?? false,
		exiting: false,
	}),
	api: ({ store, element }) => {
		let toggled = false
		return {
			toggle() {
				toggled = true
				const open = !store.get().open
				store.set({ open, exiting: !open })
			},
			opening: () => (toggled ? 'animate' : 'mount') as 'animate' | 'mount',
			trigger: () => element('trigger'),
		}
	},
	slots: (slot) => ({
		trigger: slot({
			attrs: (state, { id }) => ({
				type: 'button',
				'aria-expanded': String(state.open),
				'aria-controls': `${id}-panel`,
				...openAttrs(state.open),
			}),
			press: ({ api }) => api.toggle(),
		}),
		panel: slot({
			present: (state) => state.open || state.exiting,
			attrs: (state, { id }) => ({
				id: `${id}-panel`,
				...hiddenAttrs(state.open || state.exiting, false),
				...openAttrs(state.open),
			}),
			bind: (el, { api, store }) =>
				bindPanel(el, {
					size: (el, height) => el.style.setProperty('--ly-panel', height),
					isOpen: () => store.get().open,
					isExiting: () => store.get().exiting,
					isFindable: () => false,
					opening: api.opening,
					reveal: () => {},
					trigger: api.trigger,
					subscribe: store.subscribe,
					settled: () => {},
					exited: () => store.set({ exiting: false }),
				}),
		}),
	}),
})

export const Receipt = createParts(receipt, { trigger: 'button', panel: 'div' })
