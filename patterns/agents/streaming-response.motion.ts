import { animate, springValue, styleEffect } from 'motion'

import { buttonSwapSpring, easeOut } from '../shared/presets'

/**
 * The actions footer's entrance once a response finishes: a 220ms fade and 4px
 * rise (a fade alone under reduced motion). Mount-only: the footer's presence is
 * the component's `Show`, so this never delays an unmount.
 */
export function attachResponseFooter(
	element: HTMLElement,
	options: { animateIn: boolean },
) {
	if (!options.animateIn) return () => undefined
	const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
	const animation = animate(
		element,
		{ opacity: [0, 1], y: reduced ? 0 : [4, 0] },
		{ duration: reduced ? 0.12 : 0.22, ease: easeOut },
	)
	return () => animation.stop()
}

/** The sources chevron's half turn on a spring, following `data-open`. */
export function attachResponseChevron(element: HTMLElement) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)'),
		rotation = springValue<number>(
			element.dataset.open === 'true' ? 180 : 0,
			buttonSwapSpring,
		),
		stop = styleEffect(element, { rotate: rotation })
	const sync = () => {
		const target = element.dataset.open === 'true' ? 180 : 0
		if (reduced.matches) rotation.jump(target)
		else rotation.set(target)
	}
	const observer = new MutationObserver(sync)
	observer.observe(element, {
		attributes: true,
		attributeFilter: ['data-open'],
	})
	reduced.addEventListener('change', sync)
	return () => {
		observer.disconnect()
		reduced.removeEventListener('change', sync)
		stop()
		rotation.destroy()
	}
}
