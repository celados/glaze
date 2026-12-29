// Ported from vercel-labs/ui apps/docs/app/sink/tiles/drag.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports and exports are Glaze's.
import {
	createChange,
	createResize,
	definePrimitive,
	type ResizeBox,
	type ResizeDraft,
	type ResizeHandle,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

type DesktopState = {
	windows: Record<string, ResizeBox>
	draft: ResizeDraft | null
	stack: string[]
	active: string
	area: { w: number; h: number }
}

export const WINDOWS: Record<string, { title: string; locked?: boolean }> = {
	reminders: { title: 'Reminders' },
	console: { title: 'Console' },
	timer: { title: 'Timer', locked: true },
}

export const EDGES: Exclude<ResizeHandle, 'move' | 'se'>[] = [
	'n',
	'e',
	's',
	'w',
	'ne',
	'nw',
	'sw',
]

const desktop = definePrimitive({
	name: 'dg-desktop',
	state: (): DesktopState => ({
		windows: {
			reminders: { x: 8, y: 8, width: 122, height: 82 },
			console: { x: 108, y: 60, width: 134, height: 80 },
			timer: { x: 142, y: 8, width: 100, height: 46 },
		},
		draft: null,
		stack: ['timer', 'reminders', 'console'],
		active: 'console',
		area: { w: 250, h: 150 },
	}),
	api: (context) => {
		const { store } = context
		const change = createChange(context)
		const resize = createResize<DesktopState>(context, {
			boxes: (state) => state.windows,
			draft: 'draft',
			set: (value, details) => change('windows', value, details),
			min: () => ({ width: 96, height: 56 }),
			bounds: () => {
				const { area } = store.get()
				return { left: 0, top: 0, right: area.w, bottom: area.h }
			},
			step: () => 8,
			disabled: (key) => !!WINDOWS[key].locked,
			label: (key) => WINDOWS[key].title,
			message: ({ label, handle, box }) =>
				handle === 'move'
					? `${label} moved.`
					: `${label} is ${Math.round(box.width)} by ${Math.round(box.height)}.`,
		})
		return {
			resize,
			raise(key: string) {
				const { stack } = store.get()
				store.set({
					active: key,
					stack:
						stack[stack.length - 1] === key
							? stack
							: [...stack.filter((k) => k !== key), key],
				})
			},
		}
	},
	slots: (slot) => ({
		root: slot({
			state: (state, { api }) => {
				const box = api.resize.box(state, state.active)
				return {
					active: state.active,
					w: Math.round(box.width),
					h: Math.round(box.height),
				}
			},
			attrs: () => ({ role: 'group', 'aria-label': 'Desktop' }),
		}),
		area: slot({
			bind: (el, part) => {
				const write = () =>
					el.clientWidth &&
					part.store.set({ area: { w: el.clientWidth, h: el.clientHeight } })
				const observer = new ResizeObserver(write)
				observer.observe(el)
				write()
				return () => observer.disconnect()
			},
		}),
		window: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, { api, key }) => ({
				role: 'group',
				'aria-label': WINDOWS[key].title,
				'aria-disabled': WINDOWS[key].locked ? 'true' : undefined,
				'data-resizing': api.resize.dragging(state, key),
				'data-front':
					state.stack[state.stack.length - 1] === key ? '' : undefined,
				style: [
					api.resize.boxStyle(state, key),
					api.resize.style(state, key),
					`z-index:${state.stack.indexOf(key) + 1}`,
				]
					.filter(Boolean)
					.join(';'),
			}),
			on: { pointerdown: (_event, { api, key }) => api.raise(key) },
		}),
		titlebar: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (_state, { key }) =>
				WINDOWS[key].locked
					? {}
					: {
							tabindex: '0',
							role: 'button',
							'aria-label': `Move ${WINDOWS[key].title}`,
							'aria-keyshortcuts': 'ArrowLeft ArrowRight ArrowUp ArrowDown',
							style: 'touch-action:none',
						},
			on: {
				pointerdown: (event, { el, api, key }) =>
					api.resize.pointerdown(event, key, 'move', el!),
				keydown: (event, { api, key }) =>
					void api.resize.keydown(event, key, 'move'),
				focus: (_event, { api, key }) => api.raise(key),
			},
		}),
		edge: slot<{ id: string; box: string; handle: string }>({
			props: { id: 'string', box: 'string', handle: 'string' },
			attrs: (_state, { api, props }) => ({
				...api.resize.handleAttrs(props.handle as ResizeHandle),
				'aria-hidden': 'true',
			}),
			on: {
				pointerdown: (event, { el, api, props }) =>
					api.resize.pointerdown(
						event,
						props.box,
						props.handle as ResizeHandle,
						el!,
					),
			},
		}),
		grip: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (_state, { api, key }) => ({
				...api.resize.handleAttrs('se'),
				type: 'button',
				'aria-label': `Resize ${WINDOWS[key].title}`,
			}),
			on: {
				pointerdown: (event, { el, api, key }) =>
					api.resize.pointerdown(event, key, 'se', el!),
				keydown: (event, { api, key }) =>
					void api.resize.keydown(event, key, 'se'),
				focus: (_event, { api, key }) => api.raise(key),
			},
		}),
	}),
})

export const DesktopParts = createParts(desktop, {
	root: 'div',
	area: 'div',
	window: 'div',
	titlebar: 'div',
	edge: 'span',
	grip: 'button',
})
