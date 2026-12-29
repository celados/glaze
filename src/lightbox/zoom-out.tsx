import type { JSX } from '@solidjs/web'

import { omit } from 'solid-js'

import { useLightboxContext } from './context'
import { LightboxZoomOutDataAttributes } from './lightbox-data-attributes'
import { useOptionalZoomContext } from './zoom-context'

export interface LightboxZoomOutProps extends Omit<
	JSX.ButtonHTMLAttributes<HTMLButtonElement>,
	'ref' | 'onClick'
> {
	ref?: (el: HTMLButtonElement) => void
	onClick?: (
		event: MouseEvent & { currentTarget: HTMLButtonElement; target: Element },
	) => void
}

/**
 * Zooms the active media out.
 *
 * Ships no `aria-label` — give it visible text or your own localized label.
 */
export function LightboxZoomOut(props: LightboxZoomOutProps) {
	const rest = omit(props, 'ref', 'onClick', 'type')
	const ctx = useLightboxContext()
	// A button nested inside a specific Lightbox.Zoom controls that zoom
	// directly; otherwise fall back to the active slide's zoom via the bridge
	// so a single global button set can live in the lightbox chrome.
	const localCtx = useOptionalZoomContext()
	const target = () => localCtx ?? ctx.activeZoom()
	const disabled = () => {
		const t = target()
		return t ? !t.canZoomOut : true
	}

	const handleClick = (
		event: MouseEvent & { currentTarget: HTMLButtonElement; target: Element },
	) => {
		props.onClick?.(event)
		// A Lightbox.Slides swipe/fling is in flight — drop the click so a scroll
		// can't be hijacked into a zoom (matches the pinch/wheel gesture guards).
		if (ctx.navigationLockedRef.current) return
		target()?.zoomOut()
	}

	return (
		<button
			{...rest}
			ref={(el) => props.ref?.(el)}
			type={props.type ?? 'button'}
			{...{ [LightboxZoomOutDataAttributes.zoomOut]: '' }}
			disabled={disabled()}
			data-disabled={disabled() ? '' : undefined}
			onClick={handleClick}
		/>
	)
}
