import * as stylex from '@stylexjs/stylex'
import { animate, type AnimationPlaybackControls } from 'motion'

import { buttonStyles } from './beui-button'
import { buttonRipple, buttonSpring } from './presets'

export type ButtonMotionOptions = {
	pressScale: () => number
	hoverScale: () => number
	ripple: () => boolean
	/**
	 * Source-specific press weight; all pointer and cleanup behavior stays
	 * shared.
	 */
	spring?: {
		stiffness: number
		damping: number
		mass: number
		restSpeed?: number
	}
}

type ActiveRipple = {
	animation: AnimationPlaybackControls
}

const isDisabled = (element: HTMLElement) =>
	(element instanceof HTMLButtonElement && element.disabled) ||
	element.getAttribute('aria-disabled') === 'true'

export function attachButtonMotion(
	element: HTMLElement,
	options: ButtonMotionOptions,
) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const hover = matchMedia('(hover: hover) and (pointer: fine)')
	const originalTransform = element.style.transform
	let scaleAnimation: AnimationPlaybackControls | undefined
	const activePointers = new Set<number>()
	const ripples = new Map<HTMLElement, ActiveRipple>()
	let keyboardPressed = false
	let createdViewport = false
	let viewport = element.querySelector<HTMLElement>('[data-ripple-viewport]')

	const ensureViewport = () => {
		if (!options.ripple() || viewport) return viewport
		viewport = document.createElement('span')
		viewport.dataset.rippleViewport = ''
		viewport.className = stylex.props(buttonStyles.rippleViewport).class ?? ''
		element.appendChild(viewport)
		createdViewport = true
		return viewport
	}

	const interactive = () => !reduced.matches && !isDisabled(element)
	const targetScale = () =>
		activePointers.size > 0 || keyboardPressed
			? options.pressScale()
			: hover.matches && element.matches(':hover')
				? options.hoverScale()
				: 1
	const restoreScale = () => {
		scaleAnimation?.stop()
		// Reset Motion's cached scale as well as inline styles; a queued render can otherwise restore the pressed value.
		element.style.transform = originalTransform
		const reset = animate(element, { scale: 1 }, { duration: 0 })
		scaleAnimation = reset
		void reset.then(() => {
			if (scaleAnimation === reset) element.style.transform = originalTransform
		})
	}

	const scaleTo = (scale: number) => {
		scaleAnimation?.stop()
		if (!interactive()) {
			restoreScale()
			return
		}
		scaleAnimation = animate(
			element,
			{ scale },
			{ type: 'spring', ...(options.spring ?? buttonSpring) },
		)
	}
	const removeRipple = (ripple: HTMLElement) => {
		ripples.get(ripple)?.animation.stop()
		ripples.delete(ripple)
		ripple.remove()
	}
	const clearRipples = () => {
		for (const ripple of ripples.keys()) removeRipple(ripple)
	}
	const makeRipple = (event: PointerEvent) => {
		const rippleViewport = ensureViewport()
		if (!rippleViewport || !interactive()) return
		const rect = element.getBoundingClientRect()
		const ripple = document.createElement('span')
		ripple.className = stylex.props(buttonStyles.ripple).class ?? ''
		const size = Math.max(rect.width, rect.height) * 2
		Object.assign(ripple.style, {
			left: `${event.clientX - rect.left}px`,
			top: `${event.clientY - rect.top}px`,
			width: `${size}px`,
			height: `${size}px`,
		})
		rippleViewport.appendChild(ripple)
		const animation = animate(
			ripple,
			{ scale: [0.05, 1], opacity: [0.3, 0] },
			buttonRipple,
		)
		ripples.set(ripple, { animation })
		void animation.then(() => {
			if (ripples.get(ripple)?.animation === animation) {
				ripples.delete(ripple)
				ripple.remove()
			}
		})
	}
	const release = (event: PointerEvent) => {
		activePointers.delete(event.pointerId)
		if (activePointers.size === 0) {
			window.removeEventListener('pointerup', release)
			window.removeEventListener('pointercancel', release)
		}
		scaleTo(targetScale())
	}
	const down = (event: PointerEvent) => {
		if (event.button !== 0 || !interactive()) return
		activePointers.add(event.pointerId)
		window.addEventListener('pointerup', release)
		window.addEventListener('pointercancel', release)
		scaleTo(options.pressScale())
		makeRipple(event)
	}
	const keyDown = (event: KeyboardEvent) => {
		if (
			keyboardPressed ||
			(event.key !== 'Enter' && event.key !== ' ') ||
			!interactive()
		)
			return
		keyboardPressed = true
		scaleTo(options.pressScale())
	}
	const keyUp = (event: KeyboardEvent) => {
		if (event.key !== 'Enter' && event.key !== ' ') return
		keyboardPressed = false
		scaleTo(targetScale())
	}
	const blur = () => {
		if (!keyboardPressed) return
		keyboardPressed = false
		scaleTo(targetScale())
	}
	const enter = () => {
		if (interactive() && activePointers.size === 0 && hover.matches)
			scaleTo(options.hoverScale())
	}
	const leave = () => {
		if (activePointers.size === 0) scaleTo(1)
	}
	const policy = () => {
		if (!interactive()) {
			activePointers.clear()
			keyboardPressed = false
			window.removeEventListener('pointerup', release)
			window.removeEventListener('pointercancel', release)
			clearRipples()
			restoreScale()
			return
		}
		scaleTo(targetScale())
	}

	element.addEventListener('pointerdown', down)
	element.addEventListener('pointerenter', enter)
	element.addEventListener('pointerleave', leave)
	element.addEventListener('keydown', keyDown)
	element.addEventListener('keyup', keyUp)
	element.addEventListener('blur', blur)
	reduced.addEventListener('change', policy)
	hover.addEventListener('change', policy)
	const disabledObserver = new MutationObserver(policy)
	disabledObserver.observe(element, {
		attributes: true,
		attributeFilter: ['disabled', 'aria-disabled'],
	})
	policy()

	return () => {
		element.removeEventListener('pointerdown', down)
		element.removeEventListener('pointerenter', enter)
		element.removeEventListener('pointerleave', leave)
		element.removeEventListener('keydown', keyDown)
		element.removeEventListener('keyup', keyUp)
		element.removeEventListener('blur', blur)
		window.removeEventListener('pointerup', release)
		window.removeEventListener('pointercancel', release)
		reduced.removeEventListener('change', policy)
		hover.removeEventListener('change', policy)
		disabledObserver.disconnect()
		restoreScale()
		clearRipples()
		if (createdViewport) viewport?.remove()
	}
}
