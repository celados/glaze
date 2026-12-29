import type { JSX } from '@solidjs/web'

import { createContext, untrack, useContext } from 'solid-js'

import { surfaceLevel, surfaceScopeTheme } from '../stylex/surface'

/**
 * The surface level the children sit on, on FF's 8-step ladder (1 is the page).
 * Raised parts (menus, popovers, dialogs) read it and pick a level relative to
 * it instead of hard-coding one. FF passes the level through React context;
 * Solid context also crosses `Portal`, which CSS inheritance cannot, so a menu
 * portaled to `<body>` from inside a dialog still lands one step higher.
 */
// 0 means "nothing provided": a Solid context cannot default to undefined.
const SurfaceContext = createContext<number>(0)

/** The substrate level, 1 (the page) when no part provides one. */
export function useSurface(): number {
	return useContext(SurfaceContext) || 1
}

/**
 * The `layer` theme matching the provided substrate, or none when nothing is
 * provided: the page's own scope (set by the app on the document root) must not
 * be overwritten by a default.
 */
export function useSurfaceScope() {
	const level = useContext(SurfaceContext)
	return level === 0 ? undefined : surfaceScopeTheme(level)
}

export function SurfaceProvider(props: {
	value: number
	children?: JSX.Element
}) {
	return (
		// The level is fixed for the part's lifetime, like FF's provider value.
		<SurfaceContext value={untrack(() => surfaceLevel(props.value))}>
			{props.children}
		</SurfaceContext>
	)
}

/**
 * A raised part's content, resolved on the part's own surface: `children` (or a
 * function of the part's `state`) is read inside the provider, so a nested
 * part (a dialog in a dialog, a popover in a drawer) sees this level. Reading
 * `props.children` before the provider exists builds the children under the
 * outer owner, and they take the outer level.
 */
export function SurfaceContent<State>(props: {
	level: number
	state: State
	children?: JSX.Element | ((state: State) => JSX.Element)
}) {
	return (
		<SurfaceProvider value={props.level}>
			{resolveContent(props.children, props.state)}
		</SurfaceProvider>
	)
}

function resolveContent<State>(
	children: JSX.Element | ((state: State) => JSX.Element),
	state: State,
): JSX.Element {
	return typeof children === 'function'
		? (children as (state: State) => JSX.Element)(state)
		: children
}
