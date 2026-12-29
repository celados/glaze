import type { JSX } from '@solidjs/web'

import { omit } from 'solid-js'

import { useLightboxContext } from './context'
import { LightboxCounterDataAttributes } from './lightbox-data-attributes'

export interface LightboxCounterProps extends Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'ref' | 'children'
> {
	ref?: (el: HTMLDivElement) => void
	/**
	 * Render function for a custom counter format.
	 * @default renders "1 / 12"
	 */
	children?: (state: { current: number; total: number }) => JSX.Element
}

/**
 * The current position in the collection, and an aria-live region for screen
 * reader announcements. Default "1 / 12"; use the function children for custom
 * formatting (e.g. "Image 1 of 12").
 */
export function LightboxCounter(props: LightboxCounterProps) {
	const ctx = useLightboxContext()
	const others = omit(props, 'ref', 'children')

	const content = () => {
		const current = ctx.activeIndex() + 1
		const total = ctx.itemCount()
		const render = props.children
		return render ? render({ current, total }) : `${current} / ${total}`
	}

	return (
		<div
			{...{ [LightboxCounterDataAttributes.counter]: '' }}
			aria-live="polite"
			aria-atomic="true"
			{...others}
			ref={(el) => {
				const r = props.ref
				if (typeof r === 'function') r(el)
			}}
		>
			{content()}
		</div>
	)
}
