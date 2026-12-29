/**
 * Context published by each `LightboxItem`, ported from ramka's
 * `LightboxItemContext`. `index` and `active` are getters over reactive state,
 * so a descendant reads them inside JSX, a memo or an effect.
 */
import { createContext, useContext } from 'solid-js'

export interface LightboxItemContextValue {
	readonly index: number
	/** Whether this item is the active slide. */
	readonly active: boolean
	/**
	 * Attach to the destination `<img>`. Exposed here (in addition to the render
	 * function) so nested wrapper components can opt into the trigger-thumbnail
	 * canvas placeholder. Prefer wrapping media in `LightboxMedia`, which wires
	 * this automatically.
	 */
	imageRef: (node: HTMLImageElement | null) => void
	/** Attach to override what morphs (defaults to Media, then the image). */
	morphRef: (node: HTMLElement | null) => void
	/** Called by `LightboxMedia` to register the sized media host as the morph / placeholder target. */
	registerMedia: (node: HTMLElement | null) => void
	/** Called by `LightboxMedia` so the item can flip `data-placeholder` when it inserts or removes the canvas underlay. */
	registerPlaceholder: (setPlaceholder: ((on: boolean) => void) | null) => void
}

export const LightboxItemContext =
	createContext<LightboxItemContextValue | null>(null)

/** The enclosing item's context, or `null` outside an Item. */
export function useOptionalLightboxItemContext(): LightboxItemContextValue | null {
	return useContext(LightboxItemContext)
}

export function useLightboxItemContext(): LightboxItemContextValue {
	const context = useOptionalLightboxItemContext()
	if (context == null) {
		throw new Error('This Lightbox part must be used within a LightboxItem')
	}
	return context
}
