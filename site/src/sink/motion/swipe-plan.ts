// Ported from vercel-labs/ui apps/docs/app/sink/tiles/motion.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports (and icons in demo data) are Glaze's.
import {
	createChange,
	createSwipeActions,
	css,
	definePrimitive,
	live,
	type SwipeDraft,
	type SwipeOpen,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

export const INBOX: Record<string, { title: string; meta: string }> = {
	flight: { title: 'Flight to Lisbon', meta: 'Fri 7:40 · Gate 14' },
	invoice: { title: 'Invoice from Atlas Print', meta: 'Due Monday' },
	clusters: { title: 'Review pin clusters', meta: 'Map team · 3 comments' },
}

const swipeList = definePrimitive({
	name: 'mo-swipe-list',
	state: () => ({
		rows: Object.keys(INBOX),
		open: null as SwipeOpen | null,
		swiping: null as SwipeDraft | null,
	}),
	live: ['swiping'],
	api: (context) => {
		const change = createChange(context)
		const remove = (key: string) => {
			change(
				'rows',
				context.store.get().rows.filter((row) => row !== key),
				{ reason: 'item-press' },
			)
			context.store.set({ open: null })
		}
		const swipe = createSwipeActions(context, {
			key: 'open',
			draft: 'swiping',
			fullSwipe: () => 0.6,
			onFullSwipe: (key) => {
				remove(key)
				return true
			},
		})
		return {
			swipe,
			remove,
			restore: () =>
				change('rows', Object.keys(INBOX), { reason: 'item-press' }),
		}
	},
	slots: (slot) => ({
		root: slot({
			state: (state) => ({ rows: state.rows }),
			attrs: () => ({ role: 'list', 'aria-label': 'Inbox' }),
		}),
		row: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (_state, { key }) => ({
				role: 'listitem',
				tabindex: '0',
				'aria-label': INBOX[key]?.title,
			}),
			on: {
				pointerdown: (event, { el, api, key }) =>
					api.swipe.pointerdown(event, key, el!),
				keydown: (event, { api, key }) => void api.swipe.keydown(event, key),
			},
			bind: (el, part) => part.api.swipe.bindRow(el, part.key),
		}),
		content: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: () => ({
				style: css({ transform: 'translateX(var(--swipe-x, 0px))' }),
			}),
			live: live((state, { api, key }) => api.swipe.contentAttrs(state, key)),
		}),
		actions: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, { api, key }) => api.swipe.actionsAttrs(state, key, 'end'),
			bind: (el, part) => part.api.swipe.bindActions(el, part.key, 'end'),
		}),
		archive: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: () => ({ type: 'button' }),
			press: ({ api, key }) => api.remove(key),
		}),
		remove: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: () => ({ type: 'button' }),
			press: ({ api, key }) => api.remove(key),
		}),
		restore: slot({
			attrs: () => ({ type: 'button' }),
			press: ({ api }) => api.restore(),
		}),
	}),
})

export const SwipeParts = createParts(swipeList, {
	root: 'div',
	row: 'div',
	content: 'div',
	actions: 'div',
	archive: 'button',
	remove: 'button',
	restore: 'button',
})
