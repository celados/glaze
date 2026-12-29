// Ported from vercel-labs/ui apps/docs/app/sink/tiles/language.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports are Glaze's.
import {
	createFocusRecovery,
	createRovingFocus,
	definePrimitive,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

const stopList = definePrimitive({
	name: 'lg-stops',
	options: { onRemove: 'callback' },
	state: (options: { onRemove?: (key: string) => void }) => ({
		focused: null as string | null,
		removable: options.onRemove !== undefined,
	}),
	sync: (options) => ({ removable: options.onRemove !== undefined }),
	api: (context) => {
		const roving = createRovingFocus(context, { slot: 'stop', key: 'focused' })
		const recovery = createFocusRecovery<{ value: string; index: number }>({
			fallback: (lost) => {
				const items = roving.items()
				return (items[lost.props.index] ?? items.at(-1))?.el
			},
		})
		return {
			roving,
			recovery,
			remove: (key: string) => context.options().onRemove?.(key),
			keydown(event: KeyboardEvent, el: HTMLElement, key: string) {
				if (event.key === 'Delete' || event.key === 'Backspace') {
					event.preventDefault()
					context.options().onRemove?.(key)
					return
				}
				roving.keydown(event, el)
			},
		}
	},
	slots: (slot) => ({
		root: slot({ attrs: () => ({ role: 'listbox' }) }),
		stop: slot<{ value: string; index: number }>({
			props: { value: 'string', index: 'number' },
			attrs: (state, part) => ({
				role: 'option',
				'aria-selected': 'false',
				'aria-keyshortcuts': state.removable ? 'Delete' : undefined,
				tabindex: part.api.roving.tabIndex(state, part),
			}),
			on: {
				keydown: (event, { el, api, key }) => {
					if (el) {
						api.keydown(event, el, key)
					}
				},
			},
			bind: (el, part) => {
				const unbindFocus = part.api.roving.bind(el, part)
				const unbindRecovery = part.api.recovery.bind(el, part)
				return () => {
					unbindFocus()
					unbindRecovery()
				}
			},
		}),
	}),
})

export const { Root: StopsRoot, Stop } = createParts(stopList, {
	root: 'div',
	stop: 'div',
})
