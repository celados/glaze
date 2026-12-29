// Ported from vercel-labs/ui apps/docs/app/sink/tiles/motion.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports (and icons in demo data) are Glaze's.
import {
	createChange,
	createTransfer,
	definePrimitive,
	type TransferDraft,
	type TransferLists,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

export const CARDS: Record<string, { title: string; tag: string }> = {
	icons: { title: 'Export app icons', tag: 'Assets' },
	kerning: { title: 'Fix nav kerning', tag: 'Type' },
	legend: { title: 'Map legend colors', tag: 'Maps' },
	onboarding: { title: 'Onboarding flow v3', tag: 'Flows' },
}
export const COLUMNS: Record<string, string> = {
	backlog: 'Backlog',
	week: 'This week',
}

const board = definePrimitive({
	name: 'mo-board',
	state: () => ({
		lists: {
			backlog: ['icons', 'legend', 'onboarding'],
			week: ['kerning'],
		} as TransferLists,
		moving: null as TransferDraft | null,
	}),
	api: (context) => {
		const change = createChange(context)
		const transfer = createTransfer(context, {
			key: 'lists',
			draft: 'moving',
			set: (value, details) => change('lists', value, details),
			order: () => ['backlog', 'week'],
			label: (key) => CARDS[key]?.title,
			listLabel: (list) => COLUMNS[list],
			createAutoScroll: false,
		})
		return { transfer }
	},
	slots: (slot) => ({
		root: slot({
			state: (state, { api }) => ({ lists: api.transfer.lists(state) }),
		}),
		column: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (_state, { key }) => ({
				role: 'list',
				'aria-label': COLUMNS[key],
			}),
			bind: (el, part) => part.api.transfer.bindList(el, part.key),
		}),
		card: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, part) => ({
				role: 'listitem',
				tabindex: '0',
				'aria-roledescription': 'draggable card',
				'data-flip': part.key,
				'data-moving': part.api.transfer.moving(state, part.key)
					? ''
					: undefined,
				'data-dragging': part.api.transfer.dragging(state, part.key)
					? ''
					: undefined,
			}),
			on: {
				keydown: (event, { api, key }) => void api.transfer.keydown(event, key),
				pointerdown: (event, { api, key }) =>
					api.transfer.pointerdown(event, key),
			},
			bind: (el, part) => part.api.transfer.bindItem(el, part.key),
		}),
	}),
})

export const BoardParts = createParts(board, {
	root: 'div',
	column: 'div',
	card: 'div',
})
