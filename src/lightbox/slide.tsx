import type { JSX } from '@solidjs/web'

import { omit } from 'solid-js'

import { LightboxSlideDataAttributes } from './lightbox-data-attributes'

export interface LightboxSlideProps extends Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'ref' | 'style' | 'children'
> {
	ref?: (el: HTMLDivElement) => void
	style?: JSX.CSSProperties
	children?: JSX.Element
}

/**
 * One snap box inside `LightboxSlides`. It carries the snap contract
 * (`scroll-snap-align: center`, `scroll-snap-stop: always`, `overflow: visible`)
 * and the `data-ramka-slide` marker `LightboxSlides` measures. Slide width is
 * consumer CSS. Put a `LightboxItem` inside the slide, not the slide itself:
 * pull-to-dismiss transforms the item, and keeping that transform off the snap
 * box means the scroll layout never shifts mid-gesture.
 */
export function LightboxSlide(props: LightboxSlideProps) {
	const others = omit(props, 'ref', 'style', 'children')
	return (
		<div
			{...{ [LightboxSlideDataAttributes.slide]: '' }}
			{...others}
			ref={(el) => {
				const r = props.ref
				if (typeof r === 'function') r(el)
			}}
			style={{
				'scroll-snap-align': 'center',
				'scroll-snap-stop': 'always',
				// Snap box only: a scrollport-sized Item/Zoom stage (and zoomed media)
				// may paint outside the card without clipping.
				overflow: 'visible',
				// Containing block for absolute scrollport-fill stages in snug chrome.
				position: 'relative',
				...props.style,
			}}
		>
			{props.children}
		</div>
	)
}
