// Ported from vercel-labs/ui apps/docs/app/sink/tiles/language.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports are Glaze's.
import {
	createChange,
	createRovingFocus,
	definePrimitive,
	type ChangeDetails,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

type SchemeReason = 'item-press' | 'list-navigation'
export type Scheme = 'light' | 'dark' | 'system'

const schemePicker = definePrimitive({
	name: 'lg-scheme',
	options: {
		value: 'string',
		defaultValue: 'string',
		onValueChange: 'callback',
	},
	controlled: ['value'],
	state: (options: {
		value?: string
		defaultValue?: string
		onValueChange?: (
			value: string,
			details: ChangeDetails<SchemeReason>,
		) => void
	}) => ({
		value: options.value ?? options.defaultValue ?? 'system',
		focused: null as string | null,
	}),
	sync: (options) =>
		options.value === undefined ? {} : { value: options.value },
	api: (context) => {
		const change = createChange(context)
		const roving = createRovingFocus(context, {
			slot: 'option',
			key: 'focused',
			orientation: () => 'horizontal',
			loop: () => true,
			remember: false,
			preferred: (item) => item.key === context.store.get().value,
			claims: (state, item) => item.key === state.value,
		})
		return {
			roving,
			pick: (value: string, event?: Event) =>
				change('value', value, { reason: 'item-press', event }),
			keydown(event: KeyboardEvent, el: HTMLElement) {
				const moved = roving.keydown(event, el)
				if (moved) {
					change('value', moved.key, { reason: 'list-navigation', event })
				}
			},
		}
	},
	slots: (slot) => ({
		root: slot({ attrs: () => ({ role: 'radiogroup' }) }),
		option: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, part) => ({
				type: 'button',
				role: 'radio',
				'aria-checked': String(state.value === part.key),
				'data-checked': state.value === part.key ? '' : undefined,
				tabindex: part.api.roving.tabIndex(state, part),
			}),
			press: ({ api, key }, event) => {
				api.pick(key, event)
			},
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

export const { Root: SchemeRoot, Option: SchemeOption } = createParts(
	schemePicker,
	{
		root: 'div',
		option: 'button',
	},
)
