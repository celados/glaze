import { animate, type AnimationPlaybackControls } from 'motion'

import { easeOut } from '../../shared/presets'
export function attachFileUploadRow(root: HTMLElement) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)'),
		layers = [
			...root.querySelectorAll<HTMLElement>('[data-upload-status-layer]'),
		],
		spinner = root.querySelector<HTMLElement>('[data-upload-spinner]')!,
		controls = new Map<HTMLElement, AnimationPlaybackControls>()
	let initial = true,
		lastStatus = '',
		spin: AnimationPlaybackControls | undefined,
		generation = 0
	const sync = () => {
		const status = root.dataset.status ?? 'queued'
		if (status !== lastStatus || initial) {
			const current = ++generation,
				enter = layers.find(
					(node) => node.dataset.uploadStatusLayer === status,
				),
				old = layers.find(
					(node) => node.dataset.uploadStatusLayer === lastStatus,
				)
			for (const control of controls.values()) control.stop()
			const paint = (node: HTMLElement, p: number, y: number) => {
				node.style.opacity = `${p}`
				node.style.transform = reduced.matches ? '' : `translateY(${y}px)`
			}
			const show = () => {
				if (current !== generation || !enter) return
				enter.style.display = 'grid'
				paint(enter, 0, reduced.matches ? 0 : 4)
				controls.set(
					enter,
					animate(0, 1, {
						duration: 0.16,
						ease: easeOut,
						onUpdate: (p) => paint(enter, p, 4 * (1 - p)),
					}),
				)
			}
			for (const layer of layers)
				if (layer !== old) layer.style.display = 'none'
			if (initial) {
				if (enter) {
					enter.style.display = 'grid'
					paint(enter, 1, 0)
				}
			} else if (old) {
				controls.set(
					old,
					animate(Number(old.style.opacity || 1), 0, {
						duration: 0.16,
						ease: easeOut,
						onUpdate: (p) => paint(old, p, -4 * (1 - p)),
						onComplete: () => {
							old.style.display = 'none'
							show()
						},
					}),
				)
			} else show()
			lastStatus = status
		}
		if (status === 'uploading' && !reduced.matches) {
			if (!spin)
				spin = animate(0, 360, {
					duration: 1,
					ease: 'linear',
					repeat: Infinity,
					onUpdate: (angle) => {
						if (reduced.matches) {
							spin?.stop()
							spin = undefined
							spinner.style.transform = ''
							return
						}
						spinner.style.transform = `rotate(${angle}deg)`
					},
				})
		} else {
			spin?.stop()
			spin = undefined
			spinner.style.transform = ''
		}
		initial = false
	}
	const preference = () => {
		generation++
		for (const control of controls.values()) control.stop()
		initial = true
		sync()
	}
	const observer = new MutationObserver(sync)
	observer.observe(root, {
		attributes: true,
		attributeFilter: ['data-status'],
	})
	reduced.addEventListener('change', preference)
	sync()
	return () => {
		generation++
		observer.disconnect()
		reduced.removeEventListener('change', preference)
		for (const control of controls.values()) control.stop()
		spin?.stop()
		for (const node of [...layers, spinner])
			for (const property of ['opacity', 'transform', 'display'])
				node.style.removeProperty(property)
	}
}
