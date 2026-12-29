// Ported from vercel-labs/ui apps/docs/app/sink/tiles/motion.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports (and icons in demo data) are Glaze's.
import {
	createChange,
	createPreview,
	createRovingFocus,
	css,
	definePrimitive,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

export const THEMES: Record<string, string> = {
	clay: 'oklch(0.6 0.14 42)',
	moss: 'oklch(0.55 0.1 135)',
	harbor: 'oklch(0.5 0.11 245)',
	saffron: 'oklch(0.76 0.15 80)',
	slate: 'oklch(0.45 0.02 260)',
}
export const themeName = (key: string) => key[0].toUpperCase() + key.slice(1)

const themePicker = definePrimitive({
	name: 'mo-theme-picker',
	state: () => ({
		value: 'harbor',
		preview: null as string | null,
		focused: null as string | null,
	}),
	api: (context) => {
		const change = createChange(context)
		const preview = createPreview(context, {
			key: 'preview',
			slot: 'swatch',
			value: () => context.store.get().value,
			choose: (key, details) => change('value', key, details),
			label: themeName,
		})
		const roving = createRovingFocus(context, {
			slot: 'swatch',
			key: 'focused',
			orientation: () => 'horizontal',
			preferred: (item) => item.key === context.store.get().value,
		})
		return { preview, roving }
	},
	slots: (slot) => ({
		root: slot({
			state: (state) => ({
				shown: state.preview ?? state.value,
				previewing: state.preview !== null,
			}),
			on: {
				focusout: (event, { el, api }) => {
					if (
						api.preview.dragging() ||
						el?.contains(event.relatedTarget as Node)
					) {
						return
					}
					api.preview.clear({ reason: 'focus-out', event })
				},
			},
		}),
		group: slot({
			attrs: () => ({ role: 'radiogroup', 'aria-label': 'Event color' }),
		}),
		swatch: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, part) => ({
				role: 'radio',
				'aria-label': themeName(part.key),
				'aria-checked': String(state.value === part.key),
				tabindex: part.api.roving.tabIndex(state, part),
				'data-previewing': state.preview === part.key ? '' : undefined,
				style: css({ '--swatch': THEMES[part.key] }),
			}),
			on: {
				pointerenter: (event, { api, key }) =>
					void api.preview.show(key, { reason: 'item-hover', event }),
				pointerleave: (event, { api }) =>
					void api.preview.clear({ reason: 'item-hover', event }),
				click: (event, { api, key }) => void api.preview.choose(key, { event }),
				keydown: (event, { el, api, key }) => {
					if (api.preview.keydown(event, key) || !el) {
						return
					}
					const moved = api.roving.keydown(event, el)
					if (moved) {
						api.preview.show(moved.key, { reason: 'list-navigation', event })
					}
				},
			},
			bind: (el, part) => part.api.roving.bind(el, part),
		}),
	}),
})

export const ThemeParts = createParts(themePicker, {
	root: 'div',
	group: 'div',
	swatch: 'button',
})
