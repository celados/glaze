import { createEffect, createSignal, untrack } from 'solid-js'

/**
 * A `ref` that runs a `motion/*` attachment (`attach<Name>(element, options)`,
 * which returns its cleanup) once the element is in the DOM, and cleans it up
 * when the element goes: `<div ref={motion((el) => attachFluidDot(el))}>`.
 *
 * The attachment samples what it reads at mount. Pass `track` when it must
 * restart on a change: whenever `track`'s value changes, the attachment is
 * cleaned up and attached again with the current values.
 */
export function motion<T extends HTMLElement>(
	attach: (element: T) => () => void,
	track?: () => unknown,
) {
	const [element, setElement] = createSignal<T | null>(null)
	// The apply phase waits for Solid's DOM commit, including pending Loading trees.
	// Ref callbacks run unowned; setup and controller cleanup belong to this factory.
	createEffect(
		() => [element(), track?.()] as const,
		([next]) => {
			// Attachments sample accessors at mount; `track` restarts them.
			if (next) return untrack(() => attach(next))
		},
	)
	return (next: T | null) => {
		setElement(() => next)
	}
}
