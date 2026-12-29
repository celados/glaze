import { animate, type AnimationPlaybackControls } from 'motion'

import { easeOut } from '../../patterns/shared/presets'
export function attachActionPreviewIcon(root: HTMLElement, kind: string) {
	const reduce = matchMedia('(prefers-reduced-motion: reduce)'),
		button = root.closest('button')!
	if (kind === 'alerts') root.style.transformOrigin = 'top'
	let animation: AnimationPlaybackControls | undefined
	const enter = (event: PointerEvent) => {
		if (event.pointerType !== 'mouse' || reduce.matches) return
		animation?.stop()
		const target =
			kind === 'send'
				? { x: [0, 2, 0], y: [0, -2, 0] }
				: kind === 'copy'
					? { x: [0, 1.5, -1, 0], y: [0, -1.5, 1, 0] }
					: kind === 'download'
						? { y: [0, 2.5, 0] }
						: kind === 'archive'
							? { scale: [1, 0.9, 1] }
							: kind === 'alerts'
								? { rotate: [0, 14, -12, 8, -5, 0] }
								: { rotate: [0, 90] }
		animation = animate(root, target, {
			duration:
				kind === 'alerts'
					? 0.68
					: kind === 'settings'
						? 0.72
						: kind === 'download'
							? 0.54
							: 0.52,
			times:
				kind === 'send' || kind === 'archive'
					? [0, 0.45, 1]
					: kind === 'copy'
						? [0, 0.4, 0.7, 1]
						: kind === 'download'
							? [0, 0.42, 1]
							: kind === 'alerts'
								? [0, 0.18, 0.36, 0.54, 0.72, 1]
								: [0, 1],
			ease: easeOut,
		})
	}
	const leave = () => {
		animation?.stop()
		root.style.transform = 'none'
	}
	button.addEventListener('pointerenter', enter)
	button.addEventListener('pointerleave', leave)
	return () => {
		button.removeEventListener('pointerenter', enter)
		button.removeEventListener('pointerleave', leave)
		animation?.stop()
	}
}
export function attachActionPreviewToggle(
	root: HTMLElement,
	options: {
		state: () => boolean
		onController: (controller: { sync: () => void }) => void
	},
) {
	const paths = Array.from(root.querySelectorAll('path')),
		reduce = matchMedia('(prefers-reduced-motion: reduce)')
	let initialized = false
	const animations: AnimationPlaybackControls[] = []
	const sync = () => {
		animations.splice(0).forEach((animation) => animation.stop())
		const expanded = options.state()
		const targets = expanded
			? ['M 10 20 L 10 14 L 4 14', 'M 14 4 L 14 10 L 20 10']
			: ['M 9 21 L 3 21 L 3 15', 'M 15 3 L 21 3 L 21 9']
		paths.forEach((path, index) =>
			animations.push(
				animate(
					path,
					{ d: targets[index] },
					!initialized || reduce.matches
						? { duration: 0 }
						: { type: 'spring', bounce: 0, duration: 0.3 },
				),
			),
		)
		initialized = true
	}
	options.onController({ sync })
	reduce.addEventListener('change', sync)
	sync()
	return () => {
		animations.forEach((animation) => animation.stop())
		reduce.removeEventListener('change', sync)
	}
}
