// Ported from vercel-labs/ui apps/docs/app/sink/tiles/studio.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports are official.
import {
	createChange,
	createSpans,
	css,
	definePrimitive,
	stackSpans,
	type Span,
	type SpansDraft,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

import { clock, observeWidth } from './helpers'

type Plan = Span & { title: string; hue: number }

export const WEEK = [
	{ key: 'mon', name: 'Mon', long: 'Monday', date: 2 },
	{ key: 'tue', name: 'Tue', long: 'Tuesday', date: 3 },
	{ key: 'wed', name: 'Wed', long: 'Wednesday', date: 4 },
	{ key: 'thu', name: 'Thu', long: 'Thursday', date: 5 },
	{ key: 'fri', name: 'Fri', long: 'Friday', date: 6 },
]
export const W_START = 8 * 60
export const W_END = 18 * 60
export const HOUR_PX = 36
export const dayLong = (key: string) =>
	WEEK.find((day) => day.key === key)?.long ?? key

const weekPlan = definePrimitive({
	name: 'st-week',
	state: () => ({
		plans: [
			{
				id: 'yoga',
				track: 'mon',
				start: 9 * 60,
				end: 10 * 60,
				title: 'Yoga',
				hue: 150,
			},
			{
				id: 'sync',
				track: 'mon',
				start: 9 * 60 + 30,
				end: 11 * 60,
				title: 'Sync',
				hue: 255,
			},
			{
				id: 'ramen',
				track: 'tue',
				start: 12 * 60,
				end: 13 * 60,
				title: 'Ramen',
				hue: 40,
			},
			{
				id: 'portfolio',
				track: 'wed',
				start: 10 * 60,
				end: 11 * 60 + 30,
				title: 'Folio review',
				hue: 300,
			},
			{
				id: 'dentist',
				track: 'thu',
				start: 9 * 60 + 15,
				end: 10 * 60,
				title: 'Dentist',
				hue: 200,
			},
			{
				id: 'demo',
				track: 'fri',
				start: 10 * 60 + 30,
				end: 12 * 60,
				title: 'Demo day',
				hue: 20,
			},
		] as Plan[],
		draft: null as SpansDraft<Plan> | null,
		hover: null as { track: string; at: number } | null,
		days: 5,
	}),
	api: (context) => {
		const { store } = context
		const change = createChange(context)
		let made = 0
		type State = ReturnType<typeof store.get>
		const spans = createSpans<State, Plan>(context, {
			key: 'plans',
			draft: 'draft',
			set: (value, details) => change('plans', value, details),
			min: () => W_START,
			max: () => W_END,
			step: () => 15,
			minSize: () => 30,
			maxSize: () => 240,
			size: () => 60,
			tracks: () => WEEK.slice(0, store.get().days).map((day) => day.key),
			create: (span) => ({
				...span,
				id: `st-block-${++made}`,
				title: 'Focus time',
				hue: 85,
			}),
			label: (plan) =>
				`${plan.title}, ${dayLong(plan.track)} ${clock(plan.start)} to ${clock(plan.end)}`,
			createAutoScroll: { edge: 28 },
		})
		return {
			spans,
			hover(track: string | null, event?: PointerEvent) {
				const { hover, draft } = store.get()
				const onSpan =
					event && (event.target as Element).closest('[data-span-id]')
				if (!track || !event || onSpan || draft) {
					if (hover) {
						store.set({ hover: null })
					}
					return
				}
				const at = Math.min(
					spans.valueAt(track, event.clientX, event.clientY),
					W_END - 60,
				)
				if (hover?.track !== track || hover.at !== at) {
					store.set({ hover: { track, at } })
				}
			},
		}
	},
	slots: (slot) => ({
		root: slot<
			object,
			{
				plans: Plan[]
				hover: { track: string; at: number } | null
				days: number
			}
		>({
			// `spans(state)` hands back the stored array or the draft's, so it keeps its identity between renders.
			state: (state, { api }) => ({
				plans: api.spans.spans(state),
				hover: state.hover,
				days: state.days,
			}),
			bind: (el, { store }) =>
				observeWidth(el, (width) => {
					const days = width < 440 ? 3 : 5
					if (store.get().days !== days) {
						store.set({ days })
					}
				}),
		}),
		day: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (_state, { key }) => ({
				role: 'group',
				'aria-label': `${dayLong(key)}, November ${WEEK.find((day) => day.key === key)?.date}`,
				style: css({
					position: 'relative',
					'touch-action': 'none',
					'user-select': 'none',
				}),
			}),
			on: {
				pointerdown: (event, { api, key }) =>
					api.spans.trackPointerdown(event, key),
				pointermove: (event, { api, key }) => api.hover(key, event),
				pointerleave: (_event, { api }) => api.hover(null),
			},
			bind: (el, { api, key }) => api.spans.bindTrack(el, key),
		}),
		plan: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, { api, key }) => {
				const all = api.spans.spans(state)
				const plan = all.find((other) => other.id === key)
				if (!plan) {
					return {}
				}
				const lanes = stackSpans(
					all.filter((other) => other.track === plan.track),
				)
				return {
					...api.spans.spanAttrs(state, key),
					tabindex: '0',
					role: 'button',
					'aria-roledescription': 'event',
					'aria-label': `${plan.title}, ${dayLong(plan.track)} ${clock(plan.start)} to ${clock(plan.end)}`,
					'data-short': plan.end - plan.start < 60 ? '' : undefined,
					style: `${api.spans.spanStyle(plan, lanes.get(key))};--hue:${plan.hue}`,
				}
			},
			on: {
				pointerdown: (event, { api, key }) =>
					api.spans.spanPointerdown(event, key),
				keydown: (event, { api, key }) => void api.spans.keydown(event, key),
			},
			bind: (el, { api, key }) => api.spans.bindSpan(el, key),
		}),
	}),
})

export const WeekParts = createParts(weekPlan, {
	root: 'div',
	day: 'div',
	plan: 'div',
})
