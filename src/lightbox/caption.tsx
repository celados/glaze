import type { JSX } from '@solidjs/web'

import { omit } from 'solid-js'

import { useLightboxContext } from './context'
import { LightboxCaptionDataAttributes } from './lightbox-data-attributes'

export interface LightboxCaptionProps extends Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'ref'
> {
	ref?: (el: HTMLDivElement) => void
}

/**
 * Renders the caption of the active item, read from the registry each
 * `LightboxItem`'s `caption` prop populates. Renders nothing visible when the
 * active item has no caption, but stays in the DOM for ARIA purposes.
 */
export function LightboxCaption(props: LightboxCaptionProps) {
	const ctx = useLightboxContext()
	const others = omit(props, 'ref', 'children')

	const content = () => ctx.captionAt(ctx.activeIndex())
	const hasCaption = () => {
		const value = content()
		return value !== undefined && value !== null
	}

	return (
		<div
			{...{ [LightboxCaptionDataAttributes.caption]: '' }}
			aria-live="polite"
			aria-atomic="true"
			{...others}
			ref={(el) => {
				const r = props.ref
				if (typeof r === 'function') r(el)
			}}
			data-has-caption={hasCaption() ? '' : undefined}
		>
			{hasCaption() ? content() : null}
		</div>
	)
}
