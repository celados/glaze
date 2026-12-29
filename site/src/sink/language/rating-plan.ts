// Ported from vercel-labs/ui apps/docs/app/sink/tiles/language.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports are Glaze's.
import {
	createChange,
	createPreview,
	createRovingFocus,
	definePrimitive,
	type ChangeDetails,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

type RatingReason = 'item-press' | 'list-navigation'
type RatingOptions = {
	value?: number
	defaultValue?: number
	onValueChange?: (value: number, details: ChangeDetails<RatingReason>) => void
}

const rating = definePrimitive({
	name: 'lg-rating',
	options: {
		value: 'number',
		defaultValue: 'number',
		onValueChange: 'callback',
	},
	controlled: ['value'],
	state: (options: RatingOptions) => ({
		value: options.value ?? options.defaultValue ?? 0,
		preview: null as string | null,
		focused: null as string | null,
	}),
	sync: (options) =>
		options.value === undefined ? {} : { value: options.value },
	api: (context) => {
		const change = createChange(context)
		const rate = (value: number, event?: Event) =>
			change('value', value, { reason: 'item-press', event })
		const roving = createRovingFocus(context, {
			slot: 'star',
			key: 'focused',
			remember: false,
			preferred: (item) => Number(item.key) === context.store.get().value,
			claims: (state, item) =>
				state.value ? Number(item.key) === state.value : item.key === '1',
			move(event, { from, items, rtl }) {
				if (event.ctrlKey || event.metaKey || event.altKey) {
					return
				}
				if (event.key === 'Home') {
					return items[0]?.key
				}
				if (event.key === 'End') {
					return items[items.length - 1]?.key
				}
				const up =
					event.key === 'ArrowUp' ||
					event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')
				const down =
					event.key === 'ArrowDown' ||
					event.key === (rtl ? 'ArrowRight' : 'ArrowLeft')
				if (!up && !down) {
					return
				}
				const index = items.indexOf(from) + (up ? 1 : -1)
				return items[Math.max(0, Math.min(items.length - 1, index))]?.key
			},
		})
		const preview = createPreview(context, {
			key: 'preview',
			slot: 'star',
			value: () => null,
			choose: (key, details) => rate(Number(key), details.event),
		})
		return {
			roving,
			preview,
			rate,
			keydown(event: KeyboardEvent, el: HTMLElement) {
				const moved = roving.keydown(event, el)
				if (moved) {
					change('value', Number(moved.key), {
						reason: 'list-navigation',
						event,
					})
				}
			},
		}
	},
	slots: (slot) => ({
		root: slot({
			attrs: (state) => ({
				role: 'radiogroup',
				'data-previewing': state.preview === null ? undefined : '',
			}),
		}),
		star: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, part) => {
				const index = Number(part.key)
				const shown =
					state.preview === null ? state.value : Number(state.preview)
				return {
					type: 'button',
					role: 'radio',
					'aria-checked': String(index === state.value),
					tabindex: part.api.roving.tabIndex(state, part),
					'data-filled': index <= shown ? '' : undefined,
					style: `--i: ${index}`,
				}
			},
			press: ({ api, key }, event) => {
				api.rate(Number(key), event)
			},
			on: {
				pointerenter: (event, { api, key }) => {
					if (event.pointerType === 'mouse') {
						api.preview.show(key, { reason: 'item-hover', event })
					}
				},
				pointerleave: (event, { api }) => {
					api.preview.clear({ reason: 'item-hover', event })
				},
				keydown: (event, { el, api }) => {
					if (el) {
						api.keydown(event, el)
					}
				},
			},
			bind: (el, part) => part.api.roving.bind(el, part),
		}),
	}),
	agent: { actions: ['rate'] },
})

export const { Root: RatingRoot, Star: RatingStar } = createParts(rating, {
	root: 'div',
	star: 'button',
})
