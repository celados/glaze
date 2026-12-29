import type { JSX } from '@solidjs/web'

import { omit } from 'solid-js'

import { useLightboxContext } from './context'
import { LightboxNextDataAttributes } from './lightbox-data-attributes'

export interface LightboxNextProps extends Omit<
	JSX.ButtonHTMLAttributes<HTMLButtonElement>,
	'ref' | 'children'
> {
	ref?: (el: HTMLButtonElement) => void
	children?: JSX.Element
}

/**
 * Navigates to the next item. Auto-disables at the last item unless
 * `loop` is enabled on Root. Ships no `aria-label`: give it visible text or
 * your own localized label.
 */
export function LightboxNext(props: LightboxNextProps) {
	const ctx = useLightboxContext()
	const others = omit(props, 'ref', 'children', 'onClick')

	const disabled = () => !ctx.loop() && ctx.activeIndex() >= ctx.itemCount() - 1

	const handleClick = (
		event: MouseEvent & { currentTarget: HTMLButtonElement; target: Element },
	) => {
		const user = props.onClick
		if (typeof user === 'function') user(event)
		if (disabled()) return
		const activeIndex = ctx.activeIndex()
		const itemCount = ctx.itemCount()
		const nextIndex = ctx.loop()
			? (activeIndex + 1) % itemCount
			: Math.min(activeIndex + 1, itemCount - 1)
		ctx.navigate(nextIndex, 'button')
	}

	return (
		<button
			type="button"
			{...{ [LightboxNextDataAttributes.next]: '' }}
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
