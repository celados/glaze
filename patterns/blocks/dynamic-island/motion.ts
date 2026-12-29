import {
	animate,
	springValue,
	styleEffect,
	type AnimationPlaybackControls,
} from 'motion'

import { easeOut } from '../../shared/presets'
// beUI dynamic-island.tsx: actual dimensions keep live slots free of scale distortion.
// springValue uses the low-level millisecond clock; animate uses seconds.
const islandShellSpring = { duration: 800, bounce: 0.2 } as const
const islandContentSpring = {
	type: 'spring',
	duration: 0.8,
	bounce: 0.35,
} as const
export function attachDynamicIsland(root: HTMLElement) {
	const sizer = root.querySelector<HTMLElement>('[data-island-sizer]')!,
		reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const width = springValue<number>(126, islandShellSpring),
		height = springValue<number>(37, islandShellSpring),
		stop = styleEffect(root, { width, height })
	const update = () => {
		if (reduced.matches) {
			width.jump(sizer.offsetWidth)
			height.jump(sizer.offsetHeight)
		} else {
			width.set(sizer.offsetWidth)
			height.set(sizer.offsetHeight)
		}
	}
	const observer = new ResizeObserver(update)
	observer.observe(sizer)
	reduced.addEventListener('change', update)
	update()
	return () => {
		observer.disconnect()
		reduced.removeEventListener('change', update)
		stop()
		width.destroy()
		height.destroy()
	}
}
export function attachIslandSlot(
	element: HTMLElement,
	options: { initial: boolean; onExited: () => void },
) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let animation: AnimationPlaybackControls | undefined,
		generation = 0
	const update = (first = false) => {
		const open = element.dataset.open === 'true',
			current = ++generation
		animation?.stop()
		element.inert = !open
		element.setAttribute('aria-hidden', open ? 'false' : 'true')
		if (open) {
			element.style.position = ''
			element.style.marginLeft = ''
			element.style.left = ''
			element.style.top = ''
		} else {
			// Pop exiting live content out of measurement while it remains inert for its brief exit.
			const width = element.offsetWidth
			element.style.position = 'absolute'
			element.style.left = '50%'
			element.style.marginLeft = `${-width / 2}px`
			element.style.top = '0px'
		}
		if (first && !options.initial) {
			animation = animate(
				element,
				{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' },
				{ duration: 0 },
			)
			return
		}
		if (first) {
			animation = animate(
				element,
				{
					opacity: 0,
					scale: reduced.matches ? 1 : 0.9,
					y: reduced.matches ? 0 : -8,
					filter: reduced.matches ? 'blur(0px)' : 'blur(5px)',
				},
				{ duration: 0 },
			)
		}
		if (reduced.matches)
			animate(element, { scale: 1, y: 0, filter: 'blur(0px)' }, { duration: 0 })
		animation = animate(
			element,
			{
				opacity: open ? 1 : 0,
				scale: reduced.matches ? 1 : open ? 1 : 0.9,
				y: reduced.matches ? 0 : open ? 0 : -6,
				filter: 'blur(0px)',
			},
			reduced.matches
				? { duration: open ? 0.15 : 0.1 }
				: open
					? islandContentSpring
					: { duration: 0.08, ease: easeOut },
		)
		void Promise.resolve(animation).then(() => {
			if (current === generation && !open) options.onExited()
		})
	}
	const observer = new MutationObserver(() => update())
	observer.observe(element, {
		attributes: true,
		attributeFilter: ['data-open'],
	})
	const policy = () => update()
	reduced.addEventListener('change', policy)
	update(true)
	return () => {
		generation++
		observer.disconnect()
		reduced.removeEventListener('change', policy)
		animation?.stop()
	}
}
export function attachIslandEqualizer(element: HTMLElement) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let animations: AnimationPlaybackControls[] = []
	const update = () => {
		animations.forEach((a) => a.stop())
		animations = []
		element.querySelectorAll<HTMLElement>('[data-eq-delay]').forEach((bar) => {
			animations.push(
				animate(
					bar,
					{ scaleY: reduced.matches ? 0.6 : [0.4, 1, 0.55, 0.9, 0.4] },
					reduced.matches
						? { duration: 0 }
						: {
								duration: 1.1,
								repeat: Infinity,
								ease: 'easeInOut',
								delay: Number(bar.dataset.eqDelay),
							},
				),
			)
		})
	}
	reduced.addEventListener('change', update)
	update()
	return () => {
		reduced.removeEventListener('change', update)
		animations.forEach((a) => a.stop())
	}
}
