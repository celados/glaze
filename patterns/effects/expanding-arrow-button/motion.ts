import {
	animate,
	springValue,
	styleEffect,
	type AnimationPlaybackControls,
} from 'motion'

import { attachButtonMotion } from '../../shared/button.motion'
import { easeOut, layoutSpring } from '../../shared/presets'
export function attachExpandingArrowButton(root: HTMLButtonElement) {
	const accent = root.querySelector<HTMLElement>('[data-arrow-accent]')!,
		single = root.querySelector<HTMLElement>('[data-arrow-single]')!,
		label = root.querySelector<HTMLElement>('[data-arrow-label]')!,
		arrows = [...root.querySelectorAll<HTMLElement>('[data-arrow-trail]')],
		reduced = matchMedia('(prefers-reduced-motion: reduce)'),
		hover = matchMedia('(hover: hover) and (pointer: fine)'),
		width = springValue<number>(52, layoutSpring),
		stopWidth = styleEffect(accent, { width }),
		animations = new Map<HTMLElement, AnimationPlaybackControls>()
	let hovered = false,
		focused = false,
		previous: boolean | undefined,
		widthFrame = 0,
		targetWidth = 52
	// Source layout projection starts after the layout frame; preserve that phase before the spring.
	const moveWidth = (target: number) => {
		targetWidth = target
		if (reduced.matches) {
			cancelAnimationFrame(widthFrame)
			widthFrame = 0
			width.jump(target)
			return
		}
		if (!widthFrame)
			widthFrame = requestAnimationFrame(() => {
				widthFrame = 0
				width.set(targetWidth)
			})
	}
	const tween = (
		element: HTMLElement,
		target: Record<string, string | number>,
		duration: number,
		delay = 0,
	) => {
		animations.get(element)?.stop()
		animations.set(
			element,
			animate(element, target, {
				duration: reduced.matches ? 0 : duration,
				delay: reduced.matches ? 0 : delay,
				ease: easeOut,
			}),
		)
	}
	const update = () => {
		const active = !root.disabled && ((hover.matches && hovered) || focused),
			target = active ? root.offsetWidth - 12 : 52
		moveWidth(target)
		if (active === previous) return
		previous = active
		tween(single, { opacity: active ? 0 : 1 }, 0.1)
		tween(
			label,
			{
				opacity: active ? 0 : 1,
				transform:
					active && !reduced.matches ? 'translateX(6px)' : 'translateX(0px)',
			},
			0.12,
		)
		arrows.forEach((arrow, index) =>
			tween(
				arrow,
				{
					opacity: active ? 1 : 0,
					transform:
						active && !reduced.matches ? 'translateX(0px)' : 'translateX(-6px)',
				},
				0.18,
				active ? 0.04 + index * 0.025 : 0,
			),
		)
	}
	const enter = () => {
			hovered = true
			update()
		},
		leave = () => {
			hovered = false
			update()
		},
		focus = () => {
			focused = true
			update()
		},
		blur = () => {
			focused = false
			update()
		},
		policy = () => {
			previous = undefined
			update()
		}
	root.addEventListener('mouseenter', enter)
	root.addEventListener('mouseleave', leave)
	root.addEventListener('focus', focus)
	root.addEventListener('blur', blur)
	reduced.addEventListener('change', policy)
	hover.addEventListener('change', update)
	const resize = new ResizeObserver(update),
		observer = new MutationObserver(update)
	resize.observe(root)
	observer.observe(root, { attributes: true, attributeFilter: ['disabled'] })
	const stopPress = attachButtonMotion(root, {
		pressScale: () => 0.97,
		hoverScale: () => 1,
		ripple: () => false,
	})
	update()
	return () => {
		cancelAnimationFrame(widthFrame)
		root.removeEventListener('mouseenter', enter)
		root.removeEventListener('mouseleave', leave)
		root.removeEventListener('focus', focus)
		root.removeEventListener('blur', blur)
		reduced.removeEventListener('change', policy)
		hover.removeEventListener('change', update)
		resize.disconnect()
		observer.disconnect()
		for (const animation of animations.values()) animation.stop()
		stopWidth()
		width.destroy()
		stopPress()
	}
}
