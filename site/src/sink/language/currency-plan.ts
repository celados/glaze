// Ported from vercel-labs/ui apps/docs/app/sink/tiles/language.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports are Glaze's.
import {
	createRovingFocus,
	createTypeahead,
	definePrimitive,
	isTypeaheadKey,
	labelOf,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

const currencyList = definePrimitive({
	name: 'lg-currencies',
	state: () => ({
		focused: null as string | null,
		chosen: null as string | null,
	}),
	api: (context) => {
		const roving = createRovingFocus(context, { slot: 'item', key: 'focused' })
		const typeahead = createTypeahead()
		return {
			roving,
			choose: (code: string) => context.store.set({ chosen: code }),
			keydown(event: KeyboardEvent, el: HTMLElement) {
				if (
					event.defaultPrevented ||
					roving.keydown(event, el) ||
					!isTypeaheadKey(event)
				) {
					return
				}
				if (event.key === ' ' && typeahead.active()) {
					event.preventDefault()
				}
				const items = roving.items()
				const index = typeahead(
					event.key,
					items.map((item) => labelOf(item.el)),
					items.findIndex((item) => item.el === el),
				)
				if (index !== -1) {
					roving.focus(items[index].key)
				}
			},
		}
	},
	slots: (slot) => ({
		root: slot({ attrs: () => ({ role: 'listbox' }) }),
		item: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, part) => ({
				type: 'button',
				role: 'option',
				'aria-selected': String(state.chosen === part.key),
				tabindex: part.api.roving.tabIndex(state, part),
			}),
			press: ({ api, key }) => api.choose(key),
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

export const { Root: CurrencyList, Item: CurrencyItem } = createParts(
	currencyList,
	{
		root: 'div',
		item: 'button',
	},
)

export const CURRENCIES = [
	['Argentine peso', 'ARS'],
	['Bulgarian lev', 'BGN'],
	['Danish krone', 'DKK'],
	['Hungarian forint', 'HUF'],
	['Indian rupee', 'INR'],
	['Japanese yen', 'JPY'],
	['Korean won', 'KRW'],
	['Norwegian krone', 'NOK'],
	['Polish złoty', 'PLN'],
	['Singapore dollar', 'SGD'],
	['Swedish krona', 'SEK'],
	['Swiss franc', 'CHF'],
	['Thai baht', 'THB'],
	['Turkish lira', 'TRY'],
]
