import type { JSX } from '@solidjs/web'

import { omit } from 'solid-js'

import { useLightboxContext } from './context'
import { LightboxPreviousDataAttributes } from './lightbox-data-attributes'

export interface LightboxPreviousProps extends Omit<
	JSX.ButtonHTMLAttributes<HTMLButtonElement>,
	'ref' | 'children'
> {
	ref?: (el: HTMLButtonElement) => void
	children?: JSX.Element
}

/**
 * Navigates to the previous item. Auto-disables at the first item unless
 * `loop` is enabled on Root. Ships no `aria-label`: give it visible text or
 * your own localized label.
 */
export function LightboxPrevious(props: LightboxPreviousProps) {
	const ctx = useLightboxContext()
	const others = omit(props, 'ref', 'children', 'onClick')

	const disabled = () => !ctx.loop() && ctx.activeIndex() <= 0

	const handleClick = (
		event: MouseEvent & { currentTarget: HTMLButtonElement; target: Element },
	) => {
		const user = props.onClick
		if (typeof user === 'function') user(event)
		if (disabled()) return
		const activeIndex = ctx.activeIndex()
		const itemCount = ctx.itemCount()
		const nextIndex = ctx.loop()
			? (activeIndex - 1 + itemCount) % itemCount
			: Math.max(activeIndex - 1, 0)
		ctx.navigate(nextIndex, 'button')
	}

	return (
		<button
			type="button"
			{...{ [LightboxPreviousDataAttributes.previous]: '' }}
			{...others}
			ref={(el) => {
				const r = props.ref
				if (typeof r === 'function') r(el)
			}}
			disabled={disabled()}
			data-disabled={disabled() ? '' : undefined}
			onClick={handleClick}
		>
			{props.children}
		</button>
	)
}
