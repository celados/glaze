// Ported from vercel-labs/ui apps/docs/app/sink/tiles/motion.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports (and icons in demo data) are Glaze's.
import {
	createChange,
	createResize,
	css,
	definePrimitive,
	type ResizeBox,
	type ResizeDraft,
	type ResizeHandle,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

import { observeSize } from './shared'

export const HANDLES: Record<Exclude<ResizeHandle, 'move'>, string> = {
	nw: 'top left',
	n: 'top',
	ne: 'top right',
	e: 'right',
	se: 'bottom right',
	s: 'bottom',
	sw: 'bottom left',
	w: 'left',
}

const artboard = definePrimitive({
	name: 'mo-artboard',
	state: () => ({
		boxes: { frame: { x: 40, y: 34, width: 176, height: 108 } } as Record<
			string,
			ResizeBox
		>,
		draft: null as ResizeDraft | null,
		size: { w: 260, h: 180 },
	}),
	api: (context) => {
		const change = createChange(context)
		const resize = createResize(context, {
			boxes: (state) => state.boxes,
			draft: 'draft',
			set: (value, details) => change('boxes', value, details),
			min: () => ({ width: 72, height: 48 }),
			bounds: () => {
				const { size } = context.store.get()
				return { left: 0, top: 0, right: size.w, bottom: size.h }
			},
			step: () => 2,
			label: () => 'Hero banner',
		})
		return { resize }
	},
	slots: (slot) => ({
		root: slot({
			state: (state, { api }) => {
				const box = api.resize.box(state, 'frame')
				return { width: Math.round(box.width), height: Math.round(box.height) }
			},
			bind: (el, part) => observeSize(el, (size) => part.store.set({ size })),
		}),
		box: slot({
			attrs: (state, { api }) => {
				const box = api.resize.box(state, 'frame')
				return {
					'data-dragging': api.resize.dragging(state, 'frame') ? '' : undefined,
					style: css({
						left: `${box.x}px`,
						top: `${box.y}px`,
						width: `${box.width}px`,
						height: `${box.height}px`,
					}),
				}
			},
			on: {
				pointerdown: (event, { el, api }) => {
					if ((event.target as Element).closest('[data-resize-handle]')) {
						return
					}
					api.resize.pointerdown(event, 'frame', 'move', el!)
				},
			},
		}),
		handle: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (_state, { api, key }) => ({
				...api.resize.handleAttrs(key as ResizeHandle),
				type: 'button',
				'aria-label': `Resize ${HANDLES[key as keyof typeof HANDLES]}`,
			}),
			on: {
				pointerdown: (event, { el, api, key }) =>
					api.resize.pointerdown(event, 'frame', key as ResizeHandle, el!),
				keydown: (event, { api, key }) =>
					void api.resize.keydown(event, 'frame', key as ResizeHandle),
			},
		}),
	}),
})

export const ArtboardParts = createParts(artboard, {
	root: 'div',
	box: 'div',
	handle: 'button',
})
