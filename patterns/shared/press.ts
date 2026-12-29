import { animate, type AnimationPlaybackControls } from 'motion'

import { buttonSpring } from './presets'

export type PressOptions = {
	pressScale: () => number
	hoverScale: () => number
	spring?: {
		stiffness: number
		damping: number
		mass: number
		restSpeed?: number
	}
}

const isDisabled = (element: HTMLElement) =>
	(element instanceof HTMLButtonElement && element.disabled) ||
	element.getAttribute('aria-disabled') === 'true'

/**
 * Spring press and hover scale for a control: pointer, keyboard (Enter/Space)
 * and hover on fine pointers, off under reduced motion or while disabled.
 * Returns the cleanup.
 */
export function attachPress(element: HTMLElement, options: PressOptions) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const hover = matchMedia('(hover: hover) and (pointer: fine)')
	const originalTransform = element.style.transform
	let scaleAnimation: AnimationPlaybackControls | undefined
	const activePointers = new Set<number>()
	let keyboardPressed = false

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
	}
}
