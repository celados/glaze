import { animate, type AnimationPlaybackControls } from 'motion'

import { easeOut } from '../shared/presets'

export type AgentDisclosureMotionOptions = {
	open: () => boolean
	openHeight: () => number | 'auto'
	onController?: (controller: AgentDisclosureController) => void
}

export type AgentDisclosureController = {
	sync: () => void
}

export function attachAgentDisclosure(
	element: HTMLElement,
	options: AgentDisclosureMotionOptions,
) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let animation: AnimationPlaybackControls | undefined
	let previousOpen = options.open()
	const measure = () =>
		options.openHeight() === 'auto'
			? Math.ceil(element.scrollHeight)
			: options.openHeight()

	const sync = () => {
		const open = options.open()
		const changed = open !== previousOpen
		previousOpen = open
		const height = open ? measure() : 0
		element.style.overflow = 'hidden'
		element.style.transformOrigin = 'top'
		element.style.pointerEvents = open ? 'auto' : 'none'
		if (open) {
			element.removeAttribute('aria-hidden')
			element.inert = false
		} else {
			element.setAttribute('aria-hidden', 'true')
			element.inert = true
		}
		animation?.stop()
		if (!changed) {
			element.style.height =
				open && options.openHeight() === 'auto' ? 'auto' : `${height}px`
			element.style.opacity = open ? '1' : '0'
			if (!reduced.matches) {
				element.style.clipPath = open ? 'inset(0 0 0% 0)' : 'inset(0 0 100% 0)'
				element.style.transform = open ? 'none' : 'translateY(-4px)'
			}
			return
		}
		const active = animate(
			element,
			reduced.matches
				? { opacity: open ? 1 : 0, height }
				: {
						opacity: open ? 1 : 0,
						clipPath: open ? 'inset(0 0 0% 0)' : 'inset(0 0 100% 0)',
						y: open ? 0 : -4,
						height,
					},
			{
				duration: reduced.matches ? 0 : open ? 0.22 : 0.14,
				ease: easeOut,
			},
		)
		animation = active
		void active.then(() => {
			if (
				animation === active &&
				options.open() &&
				options.openHeight() === 'auto'
			)
				element.style.height = 'auto'
		})
	}

	sync()
	options.onController?.({ sync })

	return () => {
		animation?.stop()
		animation = undefined
	}
}
