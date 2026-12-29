// Ported from vercel-labs/ui apps/docs/app/sink/tiles/studio.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports are official.
import { createChange, definePrimitive, type ChangeDetails } from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

type ConfirmOptions = {
	defaultArmed?: boolean
	onConfirm?: () => void
	onArmedChange?: (
		armed: boolean,
		details: ChangeDetails<'press' | 'timeout' | 'escape-key'>,
	) => void
	timeout?: number
}

const confirmButton = definePrimitive({
	name: 'st-confirm',
	options: {
		defaultArmed: 'boolean',
		onConfirm: 'callback',
		onArmedChange: 'callback',
		timeout: 'number',
	},
	state: (options: ConfirmOptions) => ({
		armed: options.defaultArmed ?? false,
	}),
	api: (context) => {
		const { store, options, onDestroy } = context
		const change = createChange(context)
		let timer: ReturnType<typeof setTimeout> | undefined
		onDestroy(() => clearTimeout(timer))
		return {
			press(event?: Event) {
				clearTimeout(timer)
				if (store.get().armed) {
					change('armed', false, { reason: 'press', event })
					options().onConfirm?.()
				} else if (change('armed', true, { reason: 'press', event })) {
					timer = setTimeout(
						() => change('armed', false, { reason: 'timeout' }),
						options().timeout ?? 3000,
					)
				}
			},
			disarm(event: KeyboardEvent) {
				clearTimeout(timer)
				change('armed', false, { reason: 'escape-key', event })
			},
		}
	},
	slots: (slot) => ({
		root: slot<object, { armed: boolean }>({
			state: (state) => ({ armed: state.armed }),
			attrs: (state) => ({
				type: 'button',
				'data-armed': state.armed ? '' : undefined,
			}),
			press: ({ api }, event) => api.press(event),
			on: {
				keydown: (event, { api, store }) => {
					if (event.key !== 'Escape' || !store.get().armed) {
						return
					}
					event.preventDefault()
					api.disarm(event)
				},
			},
		}),
	}),
})

export const ConfirmParts = createParts(confirmButton, { root: 'button' })

export const TRASH_TIMEOUT = 3000
