import { createContext, useContext } from 'solid-js'

import type { NavigationSource } from './context'

export interface LightboxThumbnailStripSelectOptions {
	/** Reported to `onValueChange`. @default 'thumbnail' */
	source?: NavigationSource
}

interface LightboxThumbnailStripContextValue {
	/** Register the transform target (tablist track element). */
	registerTrack: (node: HTMLElement | null) => void
	/** Register a thumbnail element for midline / travel measurement. */
	registerThumb: (index: number, node: HTMLElement | null) => void
	/**
	 * Discrete selection into this ThumbnailStrip (pointer thumb, keyboard,
	 * Previous/Next). Owns optional scrub motion; always respects
	 * `navigationLockedRef`.
	 */
	selectIndex: (
		index: number,
		options?: LightboxThumbnailStripSelectOptions,
	) => void
}

export const LightboxThumbnailStripContext =
	createContext<LightboxThumbnailStripContextValue | null>(null)

export function useLightboxThumbnailStripContext(): LightboxThumbnailStripContextValue {
	const ctx = useLightboxThumbnailStripContextOptional()
	if (!ctx) {
		throw new Error(
			'Lightbox.ThumbnailStripTrack must be used within Lightbox.ThumbnailStrip',
		)
	}
	return ctx
}

/** `null` outside a ThumbnailStrip: `Thumbnail` uses it to optionally defer selection. */
export function useLightboxThumbnailStripContextOptional(): LightboxThumbnailStripContextValue | null {
	return useContext(LightboxThumbnailStripContext)
}
