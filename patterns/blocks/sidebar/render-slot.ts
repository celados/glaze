import type { JSX } from '@solidjs/web'

import { merge, untrack } from 'solid-js'

/** Function-form `render`: receives the part's props, returns the element. */
export type RenderProp = (props: Record<string, unknown>) => JSX.Element

/**
 * A row's function-form `render`, as the headless `Slot` calls it: the renderer
 * is chosen once per mount (it is structure), and the element props it gets
 * stay live. `elementProps` goes in as a function, which `merge` reads as a
 * memo, so a later `isActive`, rail state or class reaches the app's element (a
 * spread copy kept the first frame's `aria-current`).
 */
export function live(
	render: () => RenderProp,
	...sources: (Record<string, unknown> | (() => Record<string, unknown>))[]
) {
	return untrack(render)(merge(...sources))
}

// The tooltip's trigger handlers and ref join the row's own instead of
// replacing them (the row may itself be a menu trigger, spread by the app). Both
// are read at event time, so the latest props always answer.
function call(handler: unknown, ...args: unknown[]) {
	if (typeof handler === 'function') handler(...args)
	// Solid's bound form: [handler, data] calls handler(data, event).
	else if (Array.isArray(handler) && typeof handler[0] === 'function')
		handler[0](handler[1], ...args)
}
const callRef = (ref: unknown, element: HTMLElement): void => {
	if (typeof ref === 'function') ref(element)
	else if (Array.isArray(ref)) ref.forEach((each) => callRef(each, element))
}

export function chainTrigger(
	trigger: Record<string, unknown>,
	own: Record<string, unknown>,
) {
	const chained: Record<string, unknown> = {
		ref: (element: HTMLElement) => {
			callRef(trigger.ref, element)
			callRef(own.ref, element)
		},
	}
	for (const key of Object.keys(trigger))
		if (/^on[A-Z]/.test(key))
			chained[key] = (event: Event) => {
				call(trigger[key], event)
				call(own[key], event)
			}
	return chained
}

type Source = Record<string, unknown> | (() => Record<string, unknown>)
const read = (source: Source) =>
	typeof source === 'function' ? source() : source

/**
 * Props from several sources for one element, later sources winning, except
 * event handlers (`on*`): every source's handler runs, in order. A function
 * source is read live (`merge` reads it as a memo).
 */
export function composeProps(...sources: Source[]) {
	return merge(...sources, () => {
		const all = sources.map(read)
		const chained: Record<string, unknown> = {}
		const keys = new Set(all.flatMap((props) => Object.keys(props)))
		for (const key of keys) {
			if (!/^on[A-Z]/.test(key)) continue
			const handlers = all.map((props) => props[key]).filter(Boolean)
			if (handlers.length > 1)
				chained[key] = (event: Event) => {
					for (const handler of handlers) call(handler, event)
				}
		}
		return chained
	}) as Record<string, unknown>
}
