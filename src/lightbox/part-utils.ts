import type { JSX } from '@solidjs/web'

import { onCleanup } from 'solid-js'

/** Hand `node` to a user `ref` (Solid compiles `ref={fn}` and `ref={variable}` to a callback). */
export function callUserRef<T>(userRef: unknown, node: T): void {
	if (typeof userRef === 'function') (userRef as (node: T) => void)(node)
}

/**
 * A `style` prop (object or CSS text) as an object, so a part can lay its own
 * declarations under it. Solid's `style` diffing touches only keys it applied,
 * so properties written imperatively (pull / zoom chrome vars) survive.
 */
export function styleObject(style: unknown): JSX.CSSProperties {
	if (!style) return {}
	if (typeof style !== 'string') return style as JSX.CSSProperties
	const out: Record<string, string> = {}
	for (const declaration of style.split(';')) {
		const at = declaration.indexOf(':')
		if (at < 0) continue
		const name = declaration.slice(0, at).trim()
		const value = declaration.slice(at + 1).trim()
		if (name) out[name] = value
	}
	return out as JSX.CSSProperties
}

/** Run a user event handler (function or Solid's `[handler, data]` tuple) first. */
export function callHandler<E extends Event>(
	handler: unknown,
	event: E & { currentTarget: unknown },
): void {
	if (typeof handler === 'function') {
		;(handler as (e: E) => void)(event)
	} else if (Array.isArray(handler) && typeof handler[0] === 'function') {
		;(handler[0] as (data: unknown, e: E) => void)(handler[1], event)
	}
}

/**
 * Runs `run` when its owner (a `<Show>` branch, a list row) unmounts. Solid 2
 * forbids `onCleanup` inside a ref callback; render this beside the element
 * whose ref must be cleared instead.
 */
export function OnUnmount(props: { run: () => void }): null {
	onCleanup(() => props.run())
	return null
}
