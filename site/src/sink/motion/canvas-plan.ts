// Ported from vercel-labs/ui apps/docs/app/sink/tiles/motion.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports (and icons in demo data) are Glaze's.
import {
	IconBox,
	IconFileText,
	IconLightbulb,
	IconPencil,
} from '@celados/glaze/icons'
import {
	createChange,
	createConnect,
	createMove,
	createViewport,
	css,
	definePrimitive,
	live,
	type ConnectDraft,
	type MovePoint,
	type MoveDraft,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

export const NODES: Record<
	string,
	{ title: string; kind: string; icon: typeof IconBox; ports: ('in' | 'out')[] }
> = {
	brief: {
		title: 'Creative brief',
		kind: 'Doc',
		icon: IconFileText,
		ports: ['out'],
	},
	mood: {
		title: 'Moodboard',
		kind: 'Board',
		icon: IconLightbulb,
		ports: ['in', 'out'],
	},
	wire: {
		title: 'Wireframes',
		kind: 'Frames',
		icon: IconPencil,
		ports: ['in', 'out'],
	},
	handoff: {
		title: 'Hand-off',
		kind: 'Package',
		icon: IconBox,
		ports: ['in'],
	},
}
const NODE = { w: 156, h: 52 }
type Edge = { from: string; to: string }

export const portPoint = (port: string, at: Record<string, MovePoint>) => {
	const [node, side] = port.split(':')
	const p = at[node]
	return { x: p.x + (side === 'out' ? NODE.w : 0), y: p.y + NODE.h / 2 }
}
/** Positions with the drag offset applied to the nodes being moved. */
export const placed = (
	positions: Record<string, MovePoint>,
	moving: MoveDraft | null,
) => {
	const at: Record<string, MovePoint> = {}
	for (const [key, p] of Object.entries(positions)) {
		at[key] = moving?.keys.includes(key)
			? { x: p.x + moving.dx, y: p.y + moving.dy }
			: p
	}
	return at
}
export const curve = (a: MovePoint, b: MovePoint) => {
	const bend = Math.max(40, Math.abs(b.x - a.x) / 2)
	return `M${a.x},${a.y} C${a.x + bend},${a.y} ${b.x - bend},${b.y} ${b.x},${b.y}`
}

const flow = definePrimitive({
	name: 'mo-flow',
	state: () => ({
		viewport: { x: 0, y: 0, zoom: 1 },
		positions: {
			brief: { x: 0, y: 136 },
			mood: { x: 216, y: 16 },
			wire: { x: 216, y: 256 },
			handoff: { x: 432, y: 136 },
		} as Record<string, MovePoint>,
		moving: null as MoveDraft | null,
		edges: [
			{ from: 'brief:out', to: 'mood:in' },
			{ from: 'brief:out', to: 'wire:in' },
			{ from: 'mood:out', to: 'handoff:in' },
		] as Edge[],
		connecting: null as ConnectDraft | null,
	}),
	live: ['viewport', 'connecting'],
	api: (context) => {
		const change = createChange(context)
		const viewport = createViewport(context, {
			key: 'viewport',
			surface: () => context.element('root') ?? null,
			minZoom: () => 0.4,
			maxZoom: () => 2,
			message: (zoom) => `Canvas at ${Math.round(zoom * 100)} percent`,
		})
		const move = createMove(context, {
			key: 'positions',
			draft: 'moving',
			set: (value, details) => change('positions', value, details),
			scale: () => context.store.get().viewport.zoom,
			step: () => 8,
			label: (key) => NODES[key]?.title,
		})
		const connect = createConnect(context, {
			slot: 'port',
			draft: 'connecting',
			canConnect: (from, to) =>
				from.endsWith(':out') &&
				to.endsWith(':in') &&
				from.split(':')[0] !== to.split(':')[0],
			point: (x, y) => viewport.toCanvas(x, y),
			label: (key) =>
				`${NODES[key.split(':')[0]]?.title} ${key.endsWith(':out') ? 'output' : 'input'}`,
			connect: (from, to, details) => {
				const { edges } = context.store.get()
				const exists = edges.some(
					(edge) => edge.from === from && edge.to === to,
				)
				const next = exists
					? edges.filter((edge) => edge.from !== from || edge.to !== to)
					: [...edges, { from, to }]
				return change('edges', next, details)
			},
		})
		const fit = () => {
			const { positions } = context.store.get()
			const all = Object.values(positions)
			viewport.fit(
				{
					left: Math.min(...all.map((p) => p.x)),
					top: Math.min(...all.map((p) => p.y)),
					right: Math.max(...all.map((p) => p.x)) + NODE.w,
					bottom: Math.max(...all.map((p) => p.y)) + NODE.h,
				},
				{ padding: 28, maxZoom: 1 },
			)
			// On a phone, keep nodes readable and let the canvas pan instead.
			if (viewport.get().zoom < 0.7) {
				viewport.zoomTo(0.7)
			}
		}
		return { viewport, move, connect, fit }
	},
	slots: (slot) => ({
		root: slot({
			state: (state) => ({
				positions: state.positions,
				moving: state.moving,
				edges: state.edges,
				connecting: state.connecting,
			}),
			attrs: () => ({
				tabindex: '0',
				role: 'application',
				'aria-label': 'Design pipeline canvas',
				'aria-roledescription': 'canvas',
			}),
			on: {
				wheel: (event, { api }) => api.viewport.wheel(event),
				pointerdown: (event, { el, api }) => {
					if (event.target === el) {
						api.viewport.pointerdown(event)
					}
				},
				keydown: (event, { el, api }) => {
					if (event.target === el) {
						api.viewport.keydown(event)
					}
				},
			},
			bind: (_el, part) => {
				const frame = requestAnimationFrame(() => part.api.fit())
				return () => cancelAnimationFrame(frame)
			},
		}),
		world: slot({
			attrs: () => ({
				style: css({ position: 'absolute', left: '0', top: '0' }),
			}),
			live: live((state, { api }) => ({ style: api.viewport.style(state) })),
		}),
		node: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, { api, key }) => {
				const p = state.positions[key]
				const drag = state.moving?.keys.includes(key)
				const x = p.x + (drag ? state.moving!.dx : 0)
				const y = p.y + (drag ? state.moving!.dy : 0)
				const links = state.edges.filter(
					(edge) =>
						edge.from.startsWith(`${key}:`) || edge.to.startsWith(`${key}:`),
				).length
				return {
					tabindex: '0',
					role: 'button',
					'aria-roledescription': 'node',
					'aria-label': `${NODES[key].title}, ${links} ${links === 1 ? 'connection' : 'connections'}`,
					'aria-keyshortcuts': NODES[key].ports.includes('out')
						? 'Alt+ArrowRight C'
						: 'Alt+ArrowRight',
					'data-dragging': api.move.dragging(state, key) ? '' : undefined,
					style: css({
						left: `${x}px`,
						top: `${y}px`,
						width: `${NODE.w}px`,
						height: `${NODE.h}px`,
					}),
				}
			},
			on: {
				pointerdown: (event, { el, api, key }) => {
					if ((event.target as Element).closest('[data-port]')) {
						return
					}
					api.move.pointerdown(event, key, el!)
				},
				keydown: (event, { api, key }) => {
					if (api.connect.active()) {
						return void api.connect.keydown(event)
					}
					if (
						event.key.toLowerCase() === 'c' &&
						NODES[key].ports.includes('out')
					) {
						event.preventDefault()
						api.connect.start(`${key}:out`)
						return
					}
					api.move.keydown(event, key)
				},
				focus: (_event, { el, api }) => {
					if (el) {
						api.viewport.reveal(api.viewport.rectOf(el), { padding: 24 })
					}
				},
			},
		}),
		port: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (_state, { key }) => ({
				'data-port': key.split(':')[1],
				'aria-hidden': 'true',
			}),
			live: live((state, { api, key }) => ({
				'data-connect': api.connect.role(state, key),
			})),
			on: {
				pointerdown: (event, { el, api, key }) => {
					if (el) {
						api.connect.pointerdown(event, key, el)
					}
				},
			},
		}),
		zoom: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (_state, { key }) => ({
				type: 'button',
				'aria-label':
					key === 'in'
						? 'Zoom in'
						: key === 'out'
							? 'Zoom out'
							: 'Fit to screen',
			}),
			press: ({ api, key }) => {
				if (key === 'in') {
					api.viewport.zoomBy(1.25)
				} else if (key === 'out') {
					api.viewport.zoomBy(0.8)
				} else {
					api.fit()
				}
			},
		}),
		readout: slot({
			state: (state) => ({ percent: Math.round(state.viewport.zoom * 100) }),
		}),
	}),
})

export const FlowParts = createParts(flow, {
	root: 'div',
	world: 'div',
	node: 'div',
	port: 'span',
	zoom: 'button',
	readout: 'span',
})
