import { animate, type AnimationPlaybackControls } from 'motion'

import { buttonSwapSpring, easeOut, layoutSpring } from '../shared/presets'

// beUI TodoStatusIcon animates paths, not the row: percentage updates keep their DOM and velocity.
export function attachTodoStatus(row: HTMLElement) {
	const svg = row.querySelector<SVGSVGElement>('[data-todo-status]')!
	const background = svg.querySelector('[data-todo-background]')!
	const ring = svg.querySelector('[data-todo-ring]')!
	const check = svg.querySelector('[data-todo-check]')!
	const cross = svg.querySelector('[data-todo-cross]')!
	const strike = row.querySelector<HTMLElement>('[data-todo-strike]')!
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const animations = new Map<string, AnimationPlaybackControls>()
	let previousStatus: string | undefined
	let previousProgress: string | undefined
	let previousIndeterminate: boolean | undefined
	let initial = true
	const play = (
		key: string,
		node: Element,
		values: Record<string, number>,
		transition: object,
	) => {
		animations.get(key)?.stop()
		animations.set(
			key,
			animate(
				node,
				values,
				initial || reduced.matches ? { duration: 0 } : transition,
			),
		)
	}
	const sync = (force = false) => {
		const status = row.dataset.status ?? 'pending'
		const active = status === 'in-progress',
			complete = status === 'completed',
			cancelled = status === 'cancelled'
		const progress = row.dataset.progress
		const normalized =
			progress === undefined
				? 0.68
				: Math.min(100, Math.max(0, Number(progress))) / 100
		const indeterminate = active && progress === undefined && !reduced.matches
		if (force || status !== previousStatus) {
			play(
				'background',
				background,
				{ fillOpacity: complete ? 0.06 : 0 },
				{ duration: 0.18, ease: easeOut },
			)
			play(
				'check',
				check,
				{ pathLength: complete ? 1 : 0, opacity: complete ? 1 : 0 },
				{ duration: 0.24, ease: easeOut },
			)
			play(
				'cross',
				cross,
				{ pathLength: cancelled ? 1 : 0, opacity: cancelled ? 1 : 0 },
				{ duration: 0.2, ease: easeOut },
			)
			play(
				'strike',
				strike,
				{ scaleX: complete ? 1 : 0, opacity: complete ? 1 : 0 },
				{ duration: 0.28, delay: 0.06, ease: easeOut },
			)
		}
		if (force || status !== previousStatus || progress !== previousProgress) {
			play(
				'progress',
				ring,
				{ pathLength: active ? normalized : 0, opacity: active ? 1 : 0 },
				layoutSpring,
			)
		}
		if (force || indeterminate !== previousIndeterminate) {
			animations.get('rotate')?.stop()
			if (indeterminate) {
				animations.set(
					'rotate',
					animate(
						ring,
						{ rotate: [-90, 270] },
						{ duration: 1.1, repeat: Infinity, ease: 'linear' },
					),
				)
			} else play('rotate', ring, { rotate: -90 }, layoutSpring)
		}
		previousStatus = status
		previousProgress = progress
		previousIndeterminate = indeterminate
		initial = false
	}
	const observer = new MutationObserver(() => sync())
	observer.observe(row, {
		attributes: true,
		attributeFilter: ['data-status', 'data-progress'],
	})
	const policy = () => sync(true)
	reduced.addEventListener('change', policy)
	sync()
	return () => {
		observer.disconnect()
		reduced.removeEventListener('change', policy)
		for (const animation of animations.values()) animation.stop()
	}
}

export function attachTodoHeader(root: HTMLElement) {
	const todo = root.querySelector<HTMLElement>('[data-header-todo]')!
	const complete = root.querySelector<SVGSVGElement>('[data-header-complete]')!
	const check = complete.querySelector('path')!
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let initial = true
	let previous: boolean | undefined
	const animations: AnimationPlaybackControls[] = []
	const sync = (force = false) => {
		const done = root.dataset.complete === 'true'
		if (previous === done && !force) return
		animations.splice(0).forEach((animation) => animation.stop())
		const transition =
			initial || reduced.matches
				? { duration: 0 }
				: { type: 'spring' as const, ...buttonSwapSpring }
		animations.push(
			animate(
				todo,
				{ opacity: done ? 0 : 1, scale: done ? 0.72 : 1 },
				transition,
			),
		)
		animations.push(
			animate(
				complete,
				{ opacity: done ? 1 : 0, scale: done ? 1 : 0.72 },
				transition,
			),
		)
		animations.push(
			animate(
				check,
				{ pathLength: done ? 1 : 0 },
				initial || reduced.matches
					? { duration: 0 }
					: { duration: 0.24, ease: easeOut },
			),
		)
		previous = done
		initial = false
	}
	const observer = new MutationObserver(() => sync())
	observer.observe(root, {
		attributes: true,
		attributeFilter: ['data-complete'],
	})
	const policy = () => sync(true)
	reduced.addEventListener('change', policy)
	sync()
	return () => {
		observer.disconnect()
		reduced.removeEventListener('change', policy)
		animations.forEach((animation) => animation.stop())
	}
}
