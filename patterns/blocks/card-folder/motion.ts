import { animate, motionValue, type AnimationPlaybackControls } from 'motion'

import { easeInOut, easeOut, layoutSpring } from '../../shared/presets'
// beUI card-folder.tsx: both purse layers collapse through one bounded progress.
export function attachCardFolder(
	root: HTMLElement,
	options: {
		state: () => boolean
		onController: (controller: { sync: () => void }) => void
	},
) {
	const back = root.querySelector<HTMLElement>('[data-card-back]')!,
		front = root.querySelector<HTMLElement>('[data-card-front]')!,
		card = root.querySelector<HTMLElement>('[data-card-artwork]')!
	const action = root.querySelector<HTMLElement>('[data-card-action]')
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const progress = motionValue(options.state() ? 1 : 0)
	let animation: AnimationPlaybackControls | undefined,
		fade: AnimationPlaybackControls | undefined,
		actionAnimation: AnimationPlaybackControls | undefined
	const render = (value: number) => {
		const bounded = Math.max(0, Math.min(1, value)),
			lift = Math.sin(Math.PI * bounded),
			opacity = bounded <= 0.76 ? 1 : (1 - bounded) / 0.24
		back.style.transform = `translateY(${18 * bounded}%) scaleY(${1 - 0.82 * bounded})`
		front.style.transform = `translateY(${18 * bounded}%) rotateX(${-72 * bounded}deg)`
		card.style.transform = `translateY(${-8 * lift}%) scale(${1 + 0.01 * lift})`
		back.style.opacity = front.style.opacity = String(opacity)
	}
	const off = progress.on('change', render)
	const sync = () => {
		const open = options.state()
		animation?.stop()
		fade?.stop()
		actionAnimation?.stop()
		if (reduced.matches) {
			back.style.transform =
				front.style.transform =
				card.style.transform =
					'none'
			fade = animate(
				[back, front],
				{ opacity: open ? 0 : 1 },
				{ duration: 0.16, ease: easeOut },
			)
		} else {
			render(progress.get())
			animation = animate(progress, open ? 1 : 0, {
				duration: 0.28,
				ease: easeInOut,
			})
		}
		if (action)
			actionAnimation = animate(
				action,
				{ y: open && !reduced.matches ? -14 : 0 },
				reduced.matches ? { duration: 0 } : layoutSpring,
			)
	}
	render(progress.get())
	reduced.addEventListener('change', sync)
	options.onController({ sync })
	sync()
	return () => {
		reduced.removeEventListener('change', sync)
		animation?.stop()
		fade?.stop()
		actionAnimation?.stop()
		off()
		progress.destroy()
	}
}
