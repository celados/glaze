// Ported from vercel-labs/ui apps/docs/app/sink/tiles/language.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports are Glaze's.
import { createRovingFocus, definePrimitive } from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

const formatPicker = definePrimitive({
	name: 'lg-number-format',
	options: { defaultFormat: 'string' },
	state: (options: { defaultFormat?: string }) => ({
		format: options.defaultFormat ?? 'en-US',
		focused: null as string | null,
	}),
	api: (context) => {
		const roving = createRovingFocus(context, {
			slot: 'option',
			key: 'focused',
			orientation: () => 'horizontal',
			loop: () => true,
			remember: false,
			preferred: (item) => item.key === context.store.get().format,
			claims: (state, item) => item.key === state.format,
		})
		return {
			roving,
			select: (format: string) => context.store.set({ format }),
			keydown(event: KeyboardEvent, el: HTMLElement) {
				const moved = roving.keydown(event, el)
				if (moved) {
					context.store.set({ format: moved.key })
				}
			},
		}
	},
	slots: (slot) => ({
		root: slot<object, { format: string }>({
			state: (state) => ({ format: state.format }),
		}),
		group: slot({ attrs: () => ({ role: 'radiogroup' }) }),
		option: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, part) => ({
				type: 'button',
				role: 'radio',
				'aria-checked': String(state.format === part.key),
				'data-checked': state.format === part.key ? '' : undefined,
				tabindex: part.api.roving.tabIndex(state, part),
			}),
			press: ({ api, key }) => api.select(key),
			on: {
				keydown: (event, { el, api }) => {
					if (el) {
						api.keydown(event, el)
					}
				},
			},
			bind: (el, part) => part.api.roving.bind(el, part),
		}),
	}),
})

export const {
	Root: FormatRoot,
	Group: FormatGroup,
	Option: FormatOption,
} = createParts(formatPicker, { root: 'div', group: 'div', option: 'button' })

export const FORMATS = [
	{
		value: 'en-US',
		label: 'US',
		name: 'United States',
		currency: 'USD',
		rule: 'Commas, then a point',
	},
	{
		value: 'de-DE',
		label: 'DE',
		name: 'Germany',
		currency: 'EUR',
		rule: 'Points, then a comma',
	},
	{
		value: 'fr-FR',
		label: 'FR',
		name: 'France',
		currency: 'EUR',
		rule: 'Thin spaces, then a comma',
	},
	{
		value: 'en-IN',
		label: 'IN',
		name: 'India',
		currency: 'INR',
		rule: 'Lakh and crore grouping',
	},
	{
		value: 'de-CH',
		label: 'CH',
		name: 'Switzerland',
		currency: 'CHF',
		rule: 'Apostrophes, then a point',
	},
]
