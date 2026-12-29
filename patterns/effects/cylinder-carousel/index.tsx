import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import {
	createMemo,
	children,
	For,
	createEffect,
	untrack,
	type Element,
} from 'solid-js'

import { attachCylinderCarousel, type CylinderCarouselOptions } from './motion'
import { cylinderCarouselStyles as s } from './styles'
export interface CylinderCarouselProps extends CylinderCarouselOptions {
	children: Element
	class?: string
	styles?: stylex.StyleXStyles
	'aria-label'?: string
	ref?: (element: HTMLDivElement | null) => void
}
export function CylinderCarousel(props: CylinderCarouselProps) {
	const items = children(() => props.children)
	let controller: ReturnType<typeof attachCylinderCarousel> | undefined
	const settings = createMemo(() => ({
		itemSize: props.itemSize,
		visibleItems: props.visibleItems,
		variant: props.variant,
		minScale: props.minScale,
		dragSpeed: props.dragSpeed,
		arc: props.arc,
		snap: props.snap,
		autoRotate: props.autoRotate,
		autoRotateSpeed: props.autoRotateSpeed,
		defaultIndex: props.defaultIndex,
		onIndexChange: props.onIndexChange,
		height: props.height,
	}))
	createEffect(settings, (options) => {
		controller?.update(options)
	})
	const attach = motion((element: HTMLDivElement) => {
		controller = attachCylinderCarousel(element, settings())
		return () => {
			controller?.dispose()
			controller = undefined
		}
	})
	// Ark Carousel owns scroll-snap coordinates; these wrapped perspective balls
	// have no scroll track. Keep the source's single keyboard/pointer owner.
	return (
		<div
			role="application"
			aria-roledescription="carousel"
			aria-label={props['aria-label']}
			tabindex={0}
			data-cylinder-carousel
			class={[stylex.props(s.stage, props.styles).className, props.class]
				.filter(Boolean)
				.join(' ')}
			style={stylex.props(s.stage, props.styles).style}
			ref={[untrack(() => props.ref), attach]}
		>
			<For each={items.toArray()}>
				{(item) => (
					<div data-cylinder-ball {...stylex.attrs(s.ball)}>
						{item}
					</div>
				)}
			</For>
		</div>
	)
}
