// Ported from vercel-labs/ui apps/docs/app/sink/tiles/studio.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports are official.
import { createUndoStack, definePrimitive, matchesShortcut } from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

const NOTE_SEED = [
	'',
	'Water the ferns',
	'Water the ferns, return the library books',
	'Water the ferns, return the library books, buy oat milk',
]
const NOTE_LIMIT = 12
const NOTE_DELAY = 800

const notes = definePrimitive({
	name: 'st-notes',
	state: () => ({
		text: NOTE_SEED[NOTE_SEED.length - 1],
		back: NOTE_SEED.length - 1,
		ahead: 0,
	}),
	api: (context) => {
		const { store } = context
		const history = createUndoStack(NOTE_SEED[0], {
			limit: NOTE_LIMIT,
			groupDelay: NOTE_DELAY,
		})
		for (const text of NOTE_SEED.slice(1)) {
			history.record(text)
		}
		// The history keeps its entries private, so the step counts mirror its grouping rule.
		let open: number | null = null
		const api = {
			type(text: string) {
				const time = Date.now()
				const joins = open !== null && time - open < NOTE_DELAY
				history.record(text, { group: 'typing', time })
				open = time
				const { back } = store.get()
				store.set({
					text,
					back: joins ? back : Math.min(back + 1, NOTE_LIMIT),
					ahead: 0,
				})
			},
			seal() {
				history.seal()
				open = null
			},
			undo() {
				open = null
				const text = history.undo()
				if (text === undefined) {
					return
				}
				const { back, ahead } = store.get()
				store.set({ text, back: back - 1, ahead: ahead + 1 })
			},
			redo() {
				open = null
				const text = history.redo()
				if (text === undefined) {
					return
				}
				const { back, ahead } = store.get()
				store.set({ text, back: back + 1, ahead: ahead - 1 })
			},
			keydown(event: KeyboardEvent) {
				if (matchesShortcut(event, 'mod+shift+z')) {
					api.redo()
				} else if (matchesShortcut(event, 'mod+z')) {
					api.undo()
				} else {
					return
				}
				event.preventDefault()
			},
		}
		return api
	},
	slots: (slot) => ({
		root: slot<object, { back: number; ahead: number }>({
			state: (state) => ({ back: state.back, ahead: state.ahead }),
		}),
		input: slot({
			attrs: (state) => ({
				value: state.text,
			}),
			on: {
				input: (event, { api }) =>
					api.type((event.target as HTMLTextAreaElement).value),
				keydown: (event, { api }) => api.keydown(event),
				pointerup: (_event, { api }) => api.seal(),
			},
		}),
		undo: slot({
			attrs: (state) => ({
				type: 'button',
				disabled: state.back ? undefined : '',
			}),
			press: ({ api }) => api.undo(),
		}),
		redo: slot({
			attrs: (state) => ({
				type: 'button',
				disabled: state.ahead ? undefined : '',
			}),
			press: ({ api }) => api.redo(),
		}),
	}),
})

export const NotesParts = createParts(notes, {
	root: 'div',
	input: 'textarea',
	undo: 'button',
	redo: 'button',
})
