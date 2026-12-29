// Ported from vercel-labs/ui apps/docs/app/sink/tiles/studio.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports are official.
import {
	createChange,
	createController,
	definePrimitive,
	type ChangeDetails,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

type TimerController = {
	start: () => void
	pause: () => void
	reset: () => void
}

export const createTimerController = () => createController<TimerController>()

type TimerOptions = {
	controller?: TimerController
	duration?: number
	onRunningChange?: (
		running: boolean,
		details: ChangeDetails<'imperative' | 'timeout'>,
	) => void
}

const brewTimer = definePrimitive({
	name: 'st-timer',
	options: {
		controller: 'value',
		duration: 'number',
		onRunningChange: 'callback',
	},
	state: (options: TimerOptions) => ({
		left: options.duration ?? 240,
		running: false,
	}),
	api: (context) => {
		const { store } = context
		const change = createChange(context)
		const total = () => context.options().duration ?? 240
		let tick: ReturnType<typeof setInterval> | undefined
		let deadline = 0
		let remaining = total() * 1000
		context.onDestroy(() => clearInterval(tick))
		const show = () => {
			const left = Math.max(0, Math.ceil(remaining / 1000))
			if (left !== store.get().left) {
				store.set({ left })
			}
		}
		return {
			start() {
				if (store.get().running) {
					return
				}
				if (remaining <= 0) {
					remaining = total() * 1000
				}
				show()
				deadline = Date.now() + remaining
				change('running', true, { reason: 'imperative' })
				tick = setInterval(() => {
					remaining = deadline - Date.now()
					show()
					if (remaining > 0) {
						return
					}
					clearInterval(tick)
					change('running', false, { reason: 'timeout' })
				}, 200)
			},
			pause() {
				if (!store.get().running) {
					return
				}
				clearInterval(tick)
				remaining = deadline - Date.now()
				change('running', false, { reason: 'imperative' })
			},
			reset() {
				clearInterval(tick)
				remaining = total() * 1000
				change('running', false, { reason: 'imperative' })
				show()
			},
		}
	},
	slots: (slot) => ({
		root: slot<object, { left: number; running: boolean }>({
			state: (state) => ({ left: state.left, running: state.running }),
			attrs: (state) => ({
				role: 'timer',
				'data-running': state.running ? '' : undefined,
			}),
		}),
	}),
})

export const TimerParts = createParts(brewTimer, { root: 'div' })

export const BREW = 240
export const TIMER_CELLS = 24
