import { animate, type AnimationPlaybackControls } from 'motion'

import {
	bubblePopSpring,
	easeOut,
	layoutSpring,
	messagePopSpring,
} from '../shared/presets'

export type MessageSide = 'start' | 'end'

export type MessageMotionOptions = {
	animateIn: () => boolean
	side: () => MessageSide
}

export type MessageBubbleSurfaceOptions = {
	animateIn: () => boolean
	side: () => MessageSide
}

export function attachMessageRow(
	element: HTMLElement,
	options: MessageMotionOptions,
) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	element.style.transformOrigin =
		options.side() === 'end' ? '100% 100%' : '0% 100%'
	if (reduced.matches || !options.animateIn()) return () => undefined
	const animation = animate(
		element,
		{
			opacity: [0, 1],
			y: [8, 0],
			scale: [0.95, 1],
		},
		messagePopSpring,
	)
	return () => animation.stop()
}

export function attachMessageBubbleSurface(
	element: HTMLElement,
	options: MessageBubbleSurfaceOptions,
) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const owner = element.parentElement
	if (!owner) return () => undefined
	const animations: AnimationPlaybackControls[] = []
	let previousWidth = owner.offsetWidth
	let previousHeight = owner.offsetHeight
	const setSize = (width: number, height: number) => {
		element.style.width = `${width}px`
		element.style.height = `${height}px`
	}
	const stopSizeAnimation = () => {
		const animation = animations.pop()
		animation?.stop()
	}
	setSize(previousWidth, previousHeight)
	element.style.transformOrigin =
		options.side() === 'end' ? '100% 100%' : '0% 100%'
	if (reduced.matches || !options.animateIn()) {
		element.style.opacity = '1'
		element.style.transform = 'none'
	} else {
		animations.push(
			animate(
				element,
				{ opacity: [0, 1], scale: [0.92, 1] },
				{
					opacity: { duration: 0.12, ease: easeOut },
					scale: bubblePopSpring,
				},
			),
		)
	}

	const observer = new ResizeObserver(() => {
		const width = owner.offsetWidth
		const height = owner.offsetHeight
		if (width === previousWidth && height === previousHeight) return
		const changedWidth = width
		const changedHeight = height
		previousWidth = width
		previousHeight = height
		if (reduced.matches) {
			stopSizeAnimation()
			setSize(changedWidth, changedHeight)
			return
		}
		animations.push(
			animate(
				element,
				{ width: changedWidth, height: changedHeight },
				layoutSpring,
			),
		)
		if (animations.length > 2) animations.shift()?.stop()
	})
	observer.observe(owner)

	return () => {
		for (const animation of animations) animation.stop()
		observer.disconnect()
	}
}
