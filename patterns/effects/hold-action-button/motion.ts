import { animate, type AnimationPlaybackControlsWithThen } from 'motion'

import { attachButtonMotion } from '../../shared/button.motion'
import { easeOut } from '../../shared/presets'
export type HoldState = 'idle' | 'holding' | 'complete'
export type HoldActionEvents = {
	pointerdown: (event: PointerEvent) => void
	pointerup: (event: PointerEvent) => void
	pointercancel: (event: PointerEvent) => void
	pointerleave: (event: PointerEvent) => void
	pointermove: (event: PointerEvent) => void
	keydown: (event: KeyboardEvent) => void
	keyup: (event: KeyboardEvent) => void
	contextmenu: (event: Event) => void
}
export function attachHoldActionButton(
	root: HTMLButtonElement,
	notify: (state: HoldState) => void,
	onComplete: () => void,
	options: {
		externalEvents?: boolean
		onController?: (events: HoldActionEvents) => void
	} = {},
) {
	const fill = root.querySelector<HTMLElement>('[data-hold-fill]')!,
		labels = [...root.querySelectorAll<HTMLElement>('[data-hold-label]')],
		wave = root.querySelector<SVGElement>('[data-hold-wave]'),
		reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let state: HoldState = 'idle',
		fillAnimation: AnimationPlaybackControlsWithThen | undefined,
		waveAnimation: AnimationPlaybackControlsWithThen | undefined,
		labelAnimations: AnimationPlaybackControlsWithThen[] = [],
		generation = 0,
		pointer: number | undefined
	const render = (initial = false) => {
		const active = state !== 'idle',
			horizontal = root.dataset.holdType === 'horizontal',
			idle = horizontal ? 'translateX(-100%)' : 'translateY(115%)',
			target = reduced.matches
				? { opacity: active ? 1 : 0, transform: 'none' }
				: { opacity: 1, transform: active ? 'translate(0px, 0px)' : idle }
		fillAnimation?.stop()
		const current = ++generation,
			duration = active
				? Number(root.dataset.holdDuration ?? 1600) / 1000
				: reduced.matches
					? 0.15
					: 0.24
		fillAnimation = animate(fill, target, {
			duration: initial ? 0 : duration,
			ease: active ? 'linear' : easeOut,
		})
		void fillAnimation.then(() => {
			if (current !== generation || state !== 'holding') return
			state = 'complete'
			notify(state)
			renderLabels()
			onComplete()
		})
		waveAnimation?.stop()
		if (wave) {
			wave.style.display = reduced.matches ? 'none' : ''
			if (reduced.matches) {
				wave.style.transform = 'none'
			} else
				waveAnimation = animate(
					wave,
					{
						transform: active
							? horizontal
								? 'translateY(-50%)'
								: 'translateX(-50%)'
							: 'translate(0px, 0px)',
					},
					{
						duration: initial ? 0 : 1.1,
						ease: 'linear',
						repeat: active && !reduced.matches ? Infinity : 0,
					},
				)
		}
		renderLabels(initial)
	}
	const renderLabels = (initial = false) => {
		labelAnimations.forEach((animation) => animation.stop())
		labelAnimations = labels.map((label, index) =>
			animate(
				label,
				{
					opacity:
						index === (state === 'idle' ? 0 : state === 'holding' ? 1 : 2)
							? 1
							: 0,
				},
				{ duration: initial || reduced.matches ? 0 : 0.12, ease: easeOut },
			),
		)
	}
	const start = () => {
		if (root.disabled || state === 'holding') return
		state = 'holding'
		notify(state)
		render()
	}
	const cancel = () => {
		if (state === 'idle') return
		state = 'idle'
		notify(state)
		render()
	}
	const releaseCapture = () => {
		if (pointer === undefined) return
		try {
			if (root.hasPointerCapture(pointer)) root.releasePointerCapture(pointer)
		} catch {}
		pointer = undefined
	}
	const down = (event: PointerEvent) => {
		if (
			event.defaultPrevented ||
			event.button !== 0 ||
			root.disabled ||
			pointer !== undefined
		)
			return
		start()
		pointer = event.pointerId
		try {
			root.setPointerCapture(event.pointerId)
		} catch {
			/* Capture is optional on Safari; movement still cancels the hold. */
		}
	}
	const up = (event: PointerEvent) => {
			if (pointer !== undefined && event.pointerId !== pointer) return
			releaseCapture()
			cancel()
		},
		leave = (event: PointerEvent) => {
			if (event.pointerType !== 'touch') cancel()
		},
		move = (event: PointerEvent) => {
			if (
				state !== 'holding' ||
				(pointer !== undefined && event.pointerId !== pointer)
			)
				return
			if (event.defaultPrevented) {
				releaseCapture()
				cancel()
				return
			}
			const rect = root.getBoundingClientRect()
			if (
				event.clientX < rect.left ||
				event.clientX > rect.right ||
				event.clientY < rect.top ||
				event.clientY > rect.bottom
			)
				cancel()
		},
		keyDown = (event: KeyboardEvent) => {
			if (
				!event.defaultPrevented &&
				(event.key === ' ' || event.key === 'Enter') &&
				!event.repeat
			) {
				event.preventDefault()
				start()
			}
		},
		keyUp = (event: KeyboardEvent) => {
			if (event.key === ' ' || event.key === 'Enter') {
				event.preventDefault()
				cancel()
			}
		},
		context = (event: Event) => event.preventDefault(),
		policy = () => {
			if (root.disabled) {
				releaseCapture()
				cancel()
			}
			render()
		}
	options.onController?.({
		pointerdown: down,
		pointerup: up,
		pointercancel: up,
		pointerleave: leave,
		pointermove: move,
		keydown: keyDown,
		keyup: keyUp,
		contextmenu: context,
	})
	if (!options.externalEvents) {
		root.addEventListener('pointerdown', down)
		root.addEventListener('pointerup', up)
		root.addEventListener('pointercancel', up)
		root.addEventListener('pointerleave', leave)
		root.addEventListener('pointermove', move)
		root.addEventListener('keydown', keyDown)
		root.addEventListener('keyup', keyUp)
		root.addEventListener('contextmenu', context)
	}
	reduced.addEventListener('change', policy)
	const observer = new MutationObserver(policy)
	observer.observe(root, {
		attributes: true,
		attributeFilter: ['disabled', 'data-hold-duration', 'data-hold-type'],
	})
	const press = attachButtonMotion(root, {
		pressScale: () => 0.98,
		hoverScale: () => 1,
		ripple: () => false,
	})
	render(true)
	return () => {
		generation++
		releaseCapture()
		root.removeEventListener('pointerdown', down)
		root.removeEventListener('pointerup', up)
		root.removeEventListener('pointercancel', up)
		root.removeEventListener('pointerleave', leave)
		root.removeEventListener('pointermove', move)
		root.removeEventListener('keydown', keyDown)
		root.removeEventListener('keyup', keyUp)
		root.removeEventListener('contextmenu', context)
		reduced.removeEventListener('change', policy)
		observer.disconnect()
		fillAnimation?.stop()
		waveAnimation?.stop()
		labelAnimations.forEach((animation) => animation.stop())
		press()
	}
}
