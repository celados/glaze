// Ported from vercel-labs/ui apps/docs/app/sink/tiles/drag.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports and exports are Glaze's.
import {
	connectMessage,
	createChange,
	createConnect,
	css,
	definePrimitive,
	live,
	type ConnectDraft,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

type Cable = { from: string; to: string }
type BayState = { cables: Cable[]; drawing: ConnectDraft | null }

export const SOURCES = ['mic', 'gtr', 'bass']
export const CHANNELS = ['ch1', 'ch2', 'ch3']
export const PORTS: Record<string, { label: string; name: string }> = {
	mic: { label: 'MIC', name: 'Mic' },
	gtr: { label: 'GTR', name: 'Guitar' },
	bass: { label: 'BASS', name: 'Bass' },
	ch1: { label: 'CH 1', name: 'Channel 1' },
	ch2: { label: 'CH 2', name: 'Channel 2' },
	ch3: { label: 'CH 3', name: 'Channel 3' },
}

export function jackAt(port: string) {
	const source = SOURCES.includes(port)
	const row = (source ? SOURCES : CHANNELS).indexOf(port)
	return { x: source ? 92 : 150, y: 52 + row * 38 }
}

/** A cable hangs: both handles sit below the lower end, deeper the farther it reaches. */
export function cablePath(
	from: { x: number; y: number },
	to: { x: number; y: number },
) {
	const dx = to.x - from.x
	const sag = 12 + Math.abs(dx) * 0.12 + Math.abs(to.y - from.y) * 0.2
	const low = Math.max(from.y, to.y) + sag
	return `M${from.x},${from.y} C${from.x + dx * 0.3},${low} ${to.x - dx * 0.3},${low} ${to.x},${to.y}`
}

const bay = definePrimitive({
	name: 'dg-bay',
	state: (): BayState => ({
		cables: [{ from: 'mic', to: 'ch2' }],
		drawing: null,
	}),
	live: ['drawing'],
	api: (context) => {
		const { store } = context
		const change = createChange(context)
		const connect = createConnect<BayState>(context, {
			slot: 'jack',
			draft: 'drawing',
			canConnect: (from, to) => SOURCES.includes(from) && CHANNELS.includes(to),
			point: (clientX, clientY) => {
				const box = context.element('root')!.getBoundingClientRect()
				return { x: clientX - box.left, y: clientY - box.top }
			},
			radius: () => 30,
			label: (port) => PORTS[port].name,
			message: (message, label) =>
				message.type === 'connect'
					? `${label(message.from)} into ${label(message.to)}.`
					: connectMessage(message, label),
			connect: (from, to, details) => {
				const { cables } = store.get()
				const patched = cables.some(
					(cable) => cable.from === from && cable.to === to,
				)
				// Patching a pair again unplugs it; a channel takes one cable.
				const next = patched
					? cables.filter((cable) => cable.from !== from || cable.to !== to)
					: [...cables.filter((cable) => cable.to !== to), { from, to }]
				return change('cables', next, details)
			},
		})
		return {
			connect,
			sourceKeydown(event: KeyboardEvent, source: string) {
				if (connect.keydown(event)) {
					return
				}
				if (event.key !== 'Enter' && event.key !== ' ') {
					return
				}
				event.preventDefault()
				connect.start(source)
			},
		}
	},
	slots: (slot) => ({
		root: slot({
			state: (state) => ({ cables: state.cables }),
			attrs: () => ({ role: 'group', 'aria-label': 'Patch bay' }),
		}),
		source: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, { key }) => {
				const into = state.cables
					.filter((cable) => cable.from === key)
					.map((cable) => PORTS[cable.to].name)
				return {
					type: 'button',
					'aria-label': PORTS[key].name,
					'aria-description': `${into.length ? `Into ${into.join(', ')}. ` : ''}Press Enter to patch.`,
					'data-source': key,
				}
			},
			on: { keydown: (event, { api, key }) => api.sourceKeydown(event, key) },
		}),
		jack: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (_state, { key }) => {
				const { x, y } = jackAt(key)
				return {
					'aria-hidden': 'true',
					style: css({ left: `${x}px`, top: `${y}px`, 'touch-action': 'none' }),
				}
			},
			live: live((state, { api, key }) => ({
				'data-connect': api.connect.role(state, key),
			})),
			on: {
				pointerdown: (event, { el, api, key }) =>
					api.connect.pointerdown(event, key, el!),
			},
		}),
		draft: slot({
			live: live((state) => {
				const draft = state.drawing
				if (!draft) {
					return { d: '', 'data-source': undefined }
				}
				return {
					d: cablePath(jackAt(draft.from), draft.to ? jackAt(draft.to) : draft),
					'data-source': draft.from,
				}
			}),
		}),
		tip: slot({
			live: live((state) => {
				const draft = state.drawing
				if (!draft) {
					return { transform: 'translate(-40 -40)', 'data-source': undefined }
				}
				const at = draft.to ? jackAt(draft.to) : draft
				return {
					transform: `translate(${at.x} ${at.y})`,
					'data-source': draft.from,
				}
			}),
		}),
	}),
})

export const BayParts = createParts(bay, {
	root: 'div',
	source: 'button',
	jack: 'span',
	draft: 'path',
	tip: 'g',
})
