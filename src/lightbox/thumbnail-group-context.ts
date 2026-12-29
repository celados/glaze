import { createContext, useContext } from 'solid-js'

interface LightboxThumbnailGroupContextValue {
	/** Register a thumbnail element by index. */
	registerThumb: (index: number, node: HTMLElement | null) => void
	/** Look up a registered thumbnail for focus roving, etc. */
	getThumb: (index: number) => HTMLElement | null
}

export const LightboxThumbnailGroupContext =
	createContext<LightboxThumbnailGroupContextValue | null>(null)

/** `null` outside a ThumbnailGroup: Thumbnail may render without a group. */
export function useLightboxThumbnailGroupContextOptional(): LightboxThumbnailGroupContextValue | null {
	return useContext(LightboxThumbnailGroupContext)
}
