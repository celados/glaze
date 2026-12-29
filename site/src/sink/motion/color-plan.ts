// Ported from vercel-labs/ui apps/docs/app/sink/tiles/motion.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports (and icons in demo data) are Glaze's.
import { createArea, createChange, css, definePrimitive } from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

export const HUE = 24

export function hsvToHex(h: number, s: number, v: number) {
	const f = (n: number) => {
		const k = (n + h / 60) % 6
		return v - v * s * Math.max(0, Math.min(k, 4 - k, 1))
	}
	return `#${[f(5), f(3), f(1)]
		.map((c) =>
			Math.round(c * 255)
				.toString(16)
				.padStart(2, '0'),
		)
		.join('')}`.toUpperCase()
}

const colorPad = definePrimitive({
	name: 'mo-color-pad',
	state: () => ({ color: { s: 72, v: 86 } }),
	api: (context) => {
		const change = createChange(context)
		const area = createArea(context, {
			value: (state) => ({ x: state.color.s, y: state.color.v }),
			set: (value, details) =>
				change('color', { s: value.x, v: value.y }, details),
			x: () => ({ min: 0, max: 100, step: 1, label: 'Saturation' }),
			y: () => ({ min: 0, max: 100, step: 1, label: 'Brightness' }),
			valueText: ({ x, y }) => `${x}% saturation, ${y}% brightness`,
		})
		return { area }
	},
	slots: (slot) => ({
		root: slot({ state: (state) => ({ color: state.color }) }),
		pad: slot({
			attrs: () => ({ style: css({ '--hue': HUE }) }),
			on: {
				pointerdown: (event, { el, api }) => api.area.pointerdown(event, el!),
			},
		}),
		thumb: slot({
			attrs: (state, { api }) => ({
				...api.area.thumbAttrs(state),
				'aria-label': 'Accent color',
				style: `${api.area.thumbStyle(state)};background:${hsvToHex(HUE, state.color.s / 100, state.color.v / 100)}`,
			}),
			on: { keydown: (event, { api }) => void api.area.keydown(event) },
		}),
	}),
})

export const PadParts = createParts(colorPad, {
	root: 'div',
	pad: 'div',
	thumb: 'div',
})
