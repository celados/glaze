/**
 * Context published by `LightboxMedia` for descendants and wrappers, ported
 * from ramka's `LightboxMediaContext`. `element` is a getter over a signal.
 */
import { createContext } from 'solid-js'

export interface LightboxMediaContextValue {
	/** Media host element (morph + placeholder host). */
	readonly element: HTMLElement | null
}

export const LightboxMediaContext =
	createContext<LightboxMediaContextValue | null>(null)
