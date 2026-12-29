import * as stylex from '@stylexjs/stylex'
import {
	animate,
	springValue,
	styleEffect,
	type AnimationPlaybackControls,
} from 'motion'

import {
	contentEnter,
	contentExit,
	easeOut,
	panelSpring,
} from '../../shared/presets'
import { modalStyles } from './styles'

// The panel is UI SDK's DialogContent: UI SDK owns open state, focus, the
// inert page and the exit (CSS on data-ending-style, ./styles.ts). This
// springs the entrance, follows the content's height, and trades views through
// a blur: the leaving view is a snapshot with no focus, ids or semantics.
export function attachMorphPanel(
	panel: HTMLElement,
	placement: 'bottom' | 'center',
) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const inner = panel.querySelector<HTMLElement>('[data-modal-inner]')!
	// Layout height excludes the entrance scale, including when a view changes mid-entrance.
	const borderHeight = panel.offsetHeight - panel.clientHeight
	const height = springValue<number>(
		inner.offsetHeight + borderHeight,
		panelSpring,
	)
	const stopHeight = styleEffect(panel, { height })
	let enterAnimation: AnimationPlaybackControls | undefined
	let viewAnimation: AnimationPlaybackControls | undefined
	const ghosts = new Map<HTMLElement, AnimationPlaybackControls>()
	let previous: HTMLElement | undefined
	let currentView = ''
	let initialized = false
	const remember = () => {
		const view = inner.firstElementChild as HTMLElement | null
		if (!view || view.dataset.view === currentView) return
		currentView = view.dataset.view!
		viewAnimation?.stop()
		if (previous) {
			const ghost = previous
			// A visual exit snapshot cannot retain focus, IDs, or interactive semantics.
			ghost.inert = true
			ghost.setAttribute('aria-hidden', 'true')
			ghost.removeAttribute('id')
			ghost
				.querySelectorAll('[id]')
				.forEach((node) => node.removeAttribute('id'))
			ghost.className = stylex.attrs(modalStyles.ghost).class ?? ''
			Object.assign(ghost.style, {
				transform: 'none',
				opacity: '1',
				filter: 'none',
			})
			panel.appendChild(ghost)
			const exit = animate(
				ghost,
				{
					opacity: 0,
					y: reduced.matches ? 0 : -8,
					filter: reduced.matches ? 'none' : 'blur(4px)',
				},
				{
					...contentExit,
					duration: reduced.matches ? 0.14 : contentExit.duration,
				},
			)
			ghosts.set(ghost, exit)
			void exit.then(() => {
				ghost.remove()
				ghosts.delete(ghost)
			})
			viewAnimation = animate(
				view,
				{
					opacity: [0, 1],
					y: [reduced.matches ? 0 : 8, 0],
					filter: reduced.matches
						? ['none', 'none']
						: ['blur(4px)', 'blur(0px)'],
				},
				{
					...contentEnter,
					duration: reduced.matches ? 0.18 : contentEnter.duration,
				},
			)
		}
		// The control that changed the view left with it: focus moves to the new
		// view's first control instead of falling to the page.
		if (previous && !panel.contains(document.activeElement))
			view
				.querySelector<HTMLElement>(
					'button:not(:disabled), [href], input, [tabindex]:not([tabindex="-1"])',
				)
				?.focus()
		previous = view.cloneNode(true) as HTMLElement
	}
	const measure = () => {
		const target = inner.offsetHeight
		if (!target || panel.hasAttribute('data-closed')) return
		// Measured height avoids text distortion; springValue retains velocity on interruption.
		if (!initialized || reduced.matches) height.jump(target + borderHeight)
		else height.set(target + borderHeight)
		initialized = true
	}
	const observer = new ResizeObserver(measure)
	observer.observe(inner)
	const changes = new MutationObserver(() => {
		if (panel.hasAttribute('data-closed')) {
			enterAnimation?.stop()
			height.stop()
			viewAnimation?.stop()
		} else remember()
	})
	changes.observe(inner, { childList: true, subtree: true })
	changes.observe(panel, { attributes: true, attributeFilter: ['data-closed'] })
	// Capture the initial view immediately so a view change before the first
	// animation frame still sees `previous` and keeps focus inside the dialog.
	remember()
	const frame = requestAnimationFrame(() => {
		remember()
		measure()
		enterAnimation = animate(
			panel,
			{
				opacity: [0, 1],
				y: [reduced.matches ? 0 : placement === 'bottom' ? 40 : 20, 0],
				scale: [reduced.matches ? 1 : 0.97, 1],
			},
			reduced.matches ? { duration: 0.18, ease: easeOut } : panelSpring,
		)
	})
	const policy = () => {
		enterAnimation?.complete()
		height.jump(inner.offsetHeight + borderHeight)
		viewAnimation?.complete()
		ghosts.forEach((animation) => animation.complete())
		measure()
	}
	reduced.addEventListener('change', policy)
	return () => {
		cancelAnimationFrame(frame)
		observer.disconnect()
		changes.disconnect()
		reduced.removeEventListener('change', policy)
		stopHeight()
		height.destroy()
		enterAnimation?.stop()
		viewAnimation?.stop()
		ghosts.forEach((animation, ghost) => {
			animation.stop()
			ghost.remove()
		})
		ghosts.clear()
	}
}
