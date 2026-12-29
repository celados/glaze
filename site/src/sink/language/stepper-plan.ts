// Ported from vercel-labs/ui apps/docs/app/sink/tiles/language.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports are Glaze's.
import { createChange, definePrimitive, type ChangeDetails } from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

type StepperReason = 'increment-press' | 'decrement-press' | 'keyboard'
type StepperOptions = {
	value?: number
	defaultValue?: number
	min?: number
	max?: number
	onValueChange?: (value: number, details: ChangeDetails<StepperReason>) => void
}

const stepper = definePrimitive({
	name: 'lg-stepper',
	options: {
		value: 'number',
		defaultValue: 'number',
		min: 'number',
		max: 'number',
		onValueChange: 'callback',
	},
	controlled: ['value'],
	state: (options: StepperOptions) => ({
		value: options.value ?? options.defaultValue ?? 1,
		min: options.min ?? 1,
		max: options.max ?? 99,
	}),
	sync: (options) => ({
		...(options.value === undefined ? {} : { value: options.value }),
		min: options.min ?? 1,
		max: options.max ?? 99,
	}),
	api: (context) => {
		const change = createChange(context)
		function set(next: number, reason: StepperReason, event?: Event) {
			const { min, max, value } = context.store.get()
			const clamped = Math.min(max, Math.max(min, next))
			return clamped !== value && change('value', clamped, { reason, event })
		}
		return {
			set,
			step: (by: number, event?: Event) =>
				set(
					context.store.get().value + by,
					by > 0 ? 'increment-press' : 'decrement-press',
					event,
				),
			keydown(event: KeyboardEvent) {
				const { value, min, max } = context.store.get()
				const next = (
					{
						ArrowUp: value + 1,
						ArrowDown: value - 1,
						PageUp: value + 7,
						PageDown: value - 7,
						Home: min,
						End: max,
					} as Record<string, number>
				)[event.key]
				if (next === undefined) {
					return
				}
				event.preventDefault()
				set(next, 'keyboard', event)
			},
		}
	},
	slots: (slot) => ({
		root: slot({ attrs: () => ({ role: 'group' }) }),
		count: slot<object, { value: number }>({
			state: (state) => ({ value: state.value }),
			attrs: (state) => ({
				role: 'spinbutton',
				tabindex: '0',
				'aria-valuenow': String(state.value),
				'aria-valuemin': String(state.min),
				'aria-valuemax': String(state.max),
			}),
			on: { keydown: (event, { api }) => api.keydown(event) },
		}),
		decrement: slot({
			attrs: (state) => ({
				type: 'button',
				tabindex: '-1',
				'aria-disabled': state.value <= state.min ? 'true' : undefined,
				'data-disabled': state.value <= state.min ? '' : undefined,
			}),
			press: ({ api }, event) => api.step(-1, event),
		}),
		increment: slot({
			attrs: (state) => ({
				type: 'button',
				tabindex: '-1',
				'aria-disabled': state.value >= state.max ? 'true' : undefined,
				'data-disabled': state.value >= state.max ? '' : undefined,
			}),
			press: ({ api }, event) => api.step(1, event),
		}),
	}),
	agent: { actions: ['set'] },
})

export const {
	Root: StepperRoot,
	Count: StepperCount,
	Decrement: StepperDecrement,
	Increment: StepperIncrement,
} = createParts(stepper, {
	root: 'div',
	count: 'output',
	decrement: 'button',
	increment: 'button',
})
