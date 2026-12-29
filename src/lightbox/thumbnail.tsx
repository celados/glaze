import type { JSX } from '@solidjs/web'

import { createEffect, createMemo, omit } from 'solid-js'

import { useLightboxContext } from './context'
import { LightboxThumbnailDataAttributes } from './lightbox-data-attributes'
import { useLightboxThumbnailGroupContextOptional } from './thumbnail-group-context'
import { useLightboxThumbnailStripContextOptional } from './thumbnail-strip-context'

export interface LightboxThumbnailProps extends Omit<
	JSX.ButtonHTMLAttributes<HTMLButtonElement>,
	'ref'
> {
	/** The index of the item this thumbnail navigates to. */
	index: number
	ref?: (el: HTMLButtonElement) => void
}

/**
 * A thumbnail button that navigates to a specific item in the lightbox.
 * Uses role="tab" within a ThumbnailGroup (role="tablist"),
 * with roving tabindex for keyboard navigation.
 *
 * Inside `Lightbox.ThumbnailStrip`, selection goes through the strip so taps
 * (and ThumbnailGroup arrow keys) can scrub the linked track.
 * Outside a strip, clicks call `setActiveIndex` directly.
 */
export function LightboxThumbnail(props: LightboxThumbnailProps): JSX.Element {
	const rest = omit(props, 'index', 'ref', 'onClick')
	const ctx = useLightboxContext()
	const thumbnailStrip = useLightboxThumbnailStripContextOptional()
	const group = useLightboxThumbnailGroupContextOptional()

	const isActive = createMemo(() => props.index === ctx.activeIndex())
	// Matching ids for the WAI-ARIA Tabs association: this tab controls its
	// item's `tabpanel`, and that panel is labelled by this tab.
	const tabId = () => `${ctx.baseId}-tab-${props.index}`
	const panelId = () => `${ctx.baseId}-panel-${props.index}`

	let node: HTMLButtonElement | undefined
	createEffect(
		() => props.index,
		(index) => {
			if (!node) return
			const el = node
			group?.registerThumb(index, el)
			thumbnailStrip?.registerThumb(index, el)
			return () => {
				group?.registerThumb(index, null)
				thumbnailStrip?.registerThumb(index, null)
			}
		},
	)

	const handleClick: JSX.EventHandler<HTMLButtonElement, MouseEvent> = (
		event,
	) => {
		const user = props.onClick as unknown
		if (typeof user === 'function') user(event)
		else if (Array.isArray(user) && typeof user[0] === 'function')
			user[0](user[1], event)
		if (thumbnailStrip) {
			thumbnailStrip.selectIndex(props.index)
			return
		}
		ctx.setActiveIndex(props.index, 'thumbnail')
	}

	return (
		<button
			type="button"
			role="tab"
			{...{ [LightboxThumbnailDataAttributes.thumbnail]: '' }}
			id={tabId()}
			aria-selected={isActive() ? 'true' : 'false'}
			aria-controls={panelId()}
			tabindex={isActive() ? 0 : -1}
			{...rest}
			ref={(el) => {
				node = el
				props.ref?.(el)
			}}
			data-active={isActive() ? '' : undefined}
			data-index={String(props.index)}
			onClick={handleClick}
		/>
	)
}
