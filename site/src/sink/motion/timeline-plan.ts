// Ported from vercel-labs/ui apps/docs/app/sink/tiles/motion.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports (and icons in demo data) are Glaze's.
import {
	createChange,
	createSpans,
	definePrimitive,
	isSpanFree,
	type Span,
	type SpansDraft,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

type Booking = Span & { title: string }
export const ROOMS: Record<string, string> = {
	a: 'Studio A',
	b: 'Studio B',
	booth: 'Booth',
}
export const OPEN = 9 * 60
export const CLOSE = 17 * 60
const clock = (minutes: number) =>
	`${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`

const timeline = definePrimitive({
	name: 'mo-timeline',
	state: () => ({
		bookings: [
			{
				id: 'review',
				track: 'a',
				start: 9 * 60,
				end: 11 * 60,
				title: 'Client review',
			},
			{
				id: 'shoot',
				track: 'b',
				start: 10 * 60,
				end: 13 * 60,
				title: 'Photo shoot',
			},
			{
				id: 'demo',
				track: 'a',
				start: 13 * 60 + 30,
				end: 15 * 60 + 30,
				title: 'Sprint demo',
			},
			{
				id: 'vendor',
				track: 'booth',
				start: 11 * 60,
				end: 12 * 60 + 30,
				title: 'Vendor call',
			},
		] as Booking[],
		draft: null as SpansDraft<Booking> | null,
	}),
	api: (context) => {
		const change = createChange(context)
		let made = 0
		type State = ReturnType<typeof context.store.get>
		const spans = createSpans<State, Booking>(context, {
			key: 'bookings',
			draft: 'draft',
			set: (value, details) => change('bookings', value, details),
			axis: 'x',
			min: () => OPEN,
			max: () => CLOSE,
			step: () => 30,
			minSize: () => 30,
			overlap: false,
			tracks: () => Object.keys(ROOMS),
			create: (span) => ({ ...span, id: `hold-${++made}`, title: 'Hold' }),
			label: (b) =>
				`${b.title}, ${ROOMS[b.track]} ${clock(b.start)} to ${clock(b.end)}`,
			createAutoScroll: false,
		})
		const freeSlot = (bookings: Booking[]) => {
			for (let start = OPEN; start + 60 <= CLOSE; start += 30) {
				for (const track of Object.keys(ROOMS)) {
					const probe = { id: 'probe', track, start, end: start + 60 }
					if (isSpanFree(bookings, probe)) {
						return probe
					}
				}
			}
			return null
		}
		return {
			spans,
			freeSlot,
			addHold: () => {
				const { bookings } = context.store.get()
				const slot = freeSlot(bookings)
				if (slot) {
					change(
						'bookings',
						[...bookings, { ...slot, id: `hold-${++made}`, title: 'Hold' }],
						{ reason: 'imperative' },
					)
				}
			},
		}
	},
	slots: (slot) => ({
		root: slot({
			state: (state, { api }) => {
				const free = api.freeSlot(state.bookings)
				return {
					spans: api.spans.spans(state),
					free: free && `${ROOMS[free.track]} at ${clock(free.start)}`,
				}
			},
		}),
		track: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (_state, { key }) => ({ 'aria-label': ROOMS[key] }),
			on: {
				pointerdown: (event, { el, api, key }) => {
					if (event.target === el) {
						api.spans.trackPointerdown(event, key)
					}
				},
			},
			bind: (el, part) => part.api.spans.bindTrack(el, part.key),
		}),
		booking: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, { api, key }) => {
				const booking = api.spans.spans(state).find((b) => b.id === key)
				if (!booking) {
					return {}
				}
				return {
					...api.spans.spanAttrs(state, key),
					tabindex: '0',
					role: 'button',
					'aria-roledescription': 'booking',
					'aria-label': `${booking.title}, ${clock(booking.start)} to ${clock(booking.end)}`,
					style: api.spans.spanStyle(booking),
				}
			},
			on: {
				pointerdown: (event, { api, key }) =>
					api.spans.spanPointerdown(event, key),
				keydown: (event, { api, key }) => void api.spans.keydown(event, key),
			},
			bind: (el, part) => part.api.spans.bindSpan(el, part.key),
		}),
		add: slot({
			attrs: (state, { api }) => ({
				type: 'button',
				disabled: api.freeSlot(state.bookings) ? undefined : '',
			}),
			press: ({ api }) => api.addHold(),
		}),
	}),
})

export const TimelineParts = createParts(timeline, {
	root: 'div',
	track: 'div',
	booking: 'div',
	add: 'button',
})
