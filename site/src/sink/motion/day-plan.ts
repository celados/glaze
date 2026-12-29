// Ported from vercel-labs/ui apps/docs/app/sink/tiles/motion.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports are Glaze's.
import {
	createChange,
	createSpans,
	definePrimitive,
	stackSpans,
	type Span,
	type SpansDraft,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

export const clock = (minutes: number) =>
	`${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`

type Plan = Span & { title: string }
export const DAY_START = 8 * 60
export const DAY_END = 19 * 60

const dayPlan = definePrimitive({
	name: 'mo-day-plan',
	state: () => ({
		plans: [
			{
				id: 'standup',
				track: 'thu',
				start: 9 * 60,
				end: 9 * 60 + 30,
				title: 'Standup',
			},
			{
				id: 'kickoff',
				track: 'thu',
				start: 10 * 60,
				end: 11 * 60 + 30,
				title: 'Atlas kickoff',
			},
			{
				id: 'lunch',
				track: 'thu',
				start: 12 * 60 + 30,
				end: 13 * 60 + 30,
				title: 'Lunch with Priya',
			},
			{
				id: 'crit',
				track: 'thu',
				start: 14 * 60,
				end: 15 * 60 + 30,
				title: 'Design crit',
			},
			{
				id: 'pins',
				track: 'thu',
				start: 14 * 60 + 45,
				end: 16 * 60,
				title: 'Pin review',
			},
		] as Plan[],
		draft: null as SpansDraft<Plan> | null,
	}),
	api: (context) => {
		const change = createChange(context)
		let made = 0
		type State = ReturnType<typeof context.store.get>
		const spans = createSpans<State, Plan>(context, {
			key: 'plans',
			draft: 'draft',
			set: (value, details) => change('plans', value, details),
			axis: 'y',
			min: () => DAY_START,
			max: () => DAY_END,
			step: () => 15,
			minSize: () => 30,
			size: () => 60,
			overlap: true,
			tracks: () => ['thu'],
			create: (span) => ({ ...span, id: `new-${++made}`, title: 'New event' }),
			label: (p) => `${p.title}, ${clock(p.start)} to ${clock(p.end)}`,
			createAutoScroll: false,
		})
		return { spans }
	},
	slots: (slot) => ({
		root: slot({
			state: (state, { api }) => ({ plans: api.spans.spansOn(state, 'thu') }),
		}),
		track: slot({
			attrs: () => ({ 'aria-label': 'Thursday' }),
			on: {
				pointerdown: (event, { el, api }) => {
					if (event.target === el) {
						api.spans.trackPointerdown(event, 'thu')
					}
				},
			},
			bind: (el, part) => part.api.spans.bindTrack(el, 'thu'),
		}),
		plan: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, { api, key }) => {
				const all = api.spans.spansOn(state, 'thu')
				const plan = all.find((p) => p.id === key)
				if (!plan) {
					return {}
				}
				const lanes = stackSpans(all)
				return {
					...api.spans.spanAttrs(state, key),
					tabindex: '0',
					role: 'button',
					'aria-roledescription': 'event',
					'aria-label': `${plan.title}, ${clock(plan.start)} to ${clock(plan.end)}`,
					'data-short': plan.end - plan.start < 45 ? '' : undefined,
					style: api.spans.spanStyle(plan, lanes.get(plan.id)),
				}
			},
			on: {
				pointerdown: (event, { api, key }) =>
					api.spans.spanPointerdown(event, key),
				keydown: (event, { api, key }) => void api.spans.keydown(event, key),
			},
			bind: (el, part) => part.api.spans.bindSpan(el, part.key),
		}),
	}),
})

export const DayParts = createParts(dayPlan, {
	root: 'div',
	track: 'div',
	plan: 'div',
})
