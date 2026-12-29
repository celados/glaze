// Ported from vercel-labs/ui apps/docs/app/sink/tiles/motion.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports (and icons in demo data) are Glaze's.
import {
	createChange,
	createMove,
	css,
	definePrimitive,
	live,
	type MoveDraft,
	type MovePoint,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

import { observeSize } from './shared'

export const NOTES: Record<string, string> = {
	kickoff: 'Kickoff notes',
	lena: 'Ask Lena about fonts',
	friday: 'Ship on Friday',
}
const NOTE = { w: 108, h: 62 }

const stickies = definePrimitive({
	name: 'mo-stickies',
	state: () => ({
		positions: {
			kickoff: { x: 12, y: 12 },
			lena: { x: 132, y: 40 },
			friday: { x: 36, y: 100 },
		} as Record<string, MovePoint>,
		moving: null as MoveDraft | null,
		size: { w: 260, h: 180 },
	}),
	live: ['moving'],
	api: (context) => {
		const change = createChange(context)
		const move = createMove(context, {
			key: 'positions',
			draft: 'moving',
			set: (value, details) => change('positions', value, details),
			step: () => 4,
			bounds: () => {
				const { size } = context.store.get()
				return {
					minX: 0,
					minY: 0,
					maxX: Math.max(0, size.w - NOTE.w),
					maxY: Math.max(0, size.h - NOTE.h),
				}
			},
			label: (key) => NOTES[key],
		})
		return { move }
	},
	slots: (slot) => ({
		root: slot({
			attrs: () => ({ role: 'group', 'aria-label': 'Sticky notes' }),
			bind: (el, part) => observeSize(el, (size) => part.store.set({ size })),
		}),
		note: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, { key }) => ({
				role: 'button',
				tabindex: '0',
				'aria-roledescription': 'movable note',
				'aria-keyshortcuts':
					'Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight',
				style: css({
					left: `${state.positions[key].x}px`,
					top: `${state.positions[key].y}px`,
				}),
			}),
			live: live((state, { api, key }) => ({
				'data-dragging': api.move.dragging(state, key) ? '' : undefined,
				style: api.move.style(state, key),
			})),
			on: {
				keydown: (event, { api, key }) => void api.move.keydown(event, key),
				pointerdown: (event, { el, api, key }) =>
					api.move.pointerdown(event, key, el!),
			},
		}),
	}),
})

export const StickyParts = createParts(stickies, { root: 'div', note: 'div' })
