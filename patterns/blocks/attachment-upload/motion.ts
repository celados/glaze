import { animate, type AnimationPlaybackControls } from 'motion'

import { easeOut } from '../../shared/presets'
export function attachAttachmentRow(root: HTMLElement) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)'),
		bars = [...root.querySelectorAll<HTMLElement>('[data-wave-bar]')],
		progress = root.querySelector<HTMLElement>('[data-attachment-progress]')!,
		controls = new Map<string, AnimationPlaybackControls>()
	let audioVersion = 0,
		audioState: boolean | undefined,
		lastReduced = reduced.matches
	let uploading = false,
		playing = false,
		action = '',
		initial = true,
		progressAmount = 0,
		progressOpacity = 0,
		progressVisible = false
	const update = () => {
		const nextUpload =
				root.dataset.uploading === 'true' || root.dataset.complete === 'true',
			nextPlaying = root.dataset.playing === 'true',
			nextAction = root.dataset.actionState ?? 'idle'
		if (initial || nextUpload !== uploading) {
			controls.get('progress')?.stop()
			controls.get('progress-opacity')?.stop()
			if (nextUpload) {
				const from = progressVisible ? progressAmount : 0
				progressVisible = true
				progress.style.display = ''
				progressOpacity = 1
				progress.style.opacity = '1'
				const paint = (p: number) => {
					progressAmount = p
					progress.style.transform = `scaleX(${p})`
				}
				paint(from)
				controls.set(
					'progress',
					animate(from, 1, {
						duration: reduced.matches ? 0.1 : 0.9,
						ease: easeOut,
						onUpdate: paint,
					}),
				)
			} else if (initial || reduced.matches) {
				progress.style.display = 'none'
				progressVisible = false
				progressOpacity = 0
			} else
				controls.set(
					'progress-opacity',
					animate(progressOpacity, 0, {
						duration: 0.9,
						ease: easeOut,
						onUpdate: (p) => {
							progressOpacity = p
							progress.style.opacity = `${p}`
						},
						onComplete: () => {
							progress.style.display = 'none'
							progressVisible = false
						},
					}),
				)
			uploading = nextUpload
		}
		if (audioState !== nextPlaying) {
			const version = ++audioVersion,
				icons = [...root.querySelectorAll<HTMLElement>('[data-audio-icon]')],
				next = icons.find(
					(node) => node.dataset.audioIcon === (nextPlaying ? 'pause' : 'play'),
				),
				old = icons.find(
					(node) => node.dataset.audioIcon === (audioState ? 'pause' : 'play'),
				)
			controls.get('audio-in')?.stop()
			controls.get('audio-out')?.stop()
			const paint = (node: HTMLElement, p: number) => {
				node.style.opacity = `${p}`
				node.style.transform = reduced.matches ? '' : `scale(${0.8 + 0.2 * p})`
			}
			const enter = () => {
				if (version !== audioVersion || !next) return
				next.style.display = ''
				paint(next, 0)
				controls.set(
					'audio-in',
					animate(0, 1, {
						duration: 0.2,
						ease: easeOut,
						onUpdate: (p) => paint(next, p),
					}),
				)
			}
			if (audioState === undefined) {
				for (const node of icons) {
					node.style.display = node === next ? '' : 'none'
					paint(node, 1)
				}
			} else if (old) {
				controls.set(
					'audio-out',
					animate(Number(old.style.opacity || 1), 0, {
						duration: 0.2,
						ease: easeOut,
						onUpdate: (p) => paint(old, p),
						onComplete: () => {
							old.style.display = 'none'
							enter()
						},
					}),
				)
			} else enter()
			audioState = nextPlaying
		}
		if (initial || nextPlaying !== playing || reduced.matches) {
			for (let i = 0; i < bars.length; i++) {
				controls.get(`wave${i}`)?.stop()
				bars[i]!.style.transform = ''
				if (nextPlaying && !reduced.matches)
					controls.set(
						`wave${i}`,
						animate(0.72, [0.72, 1, 0.78], {
							duration: 0.55,
							ease: easeOut,
							repeat: Infinity,
							delay: i * 0.018,
							onUpdate: (p) => {
								// Continuous animation can receive a frame before Chrome dispatches its media-query change event.
								if (reduced.matches !== lastReduced) {
									change()
									return
								}
								if (reduced.matches) return
								bars[i]!.style.transform = `scaleY(${p})`
							},
						}),
					)
			}
			playing = nextPlaying
		}
		if (initial || action !== nextAction || reduced.matches) {
			controls.get('remove')?.stop()
			controls.get('complete')?.stop()
			const spinner = root.querySelector<HTMLElement>('[data-removing-spinner]')
			if (spinner) {
				spinner.style.transform = ''
				if (!reduced.matches)
					controls.set(
						'remove',
						animate(0, 360, {
							duration: 0.7,
							ease: 'linear',
							repeat: Infinity,
							onUpdate: (p) => {
								spinner.style.transform = `rotate(${p}deg)`
							},
						}),
					)
			}
			const check = root.querySelector<HTMLElement>('[data-complete-mark]')
			if (check) {
				const paint = (p: number) => {
					check.style.opacity = `${p}`
					check.style.transform = reduced.matches
						? ''
						: `scale(${0.75 + 0.25 * p})`
				}
				paint(0)
				controls.set(
					'complete',
					animate(0, 1, { duration: 0.2, ease: easeOut, onUpdate: paint }),
				)
			}
			action = nextAction
		}
		initial = false
	}
	const change = () => {
		lastReduced = reduced.matches
		audioVersion++
		audioState = undefined
		for (const control of controls.values()) control.stop()
		for (const bar of bars) bar.style.transform = ''
		if (uploading) {
			progressAmount = 1
			progress.style.transform = 'scaleX(1)'
			progress.style.opacity = '1'
		} else {
			progress.style.display = 'none'
			progressVisible = false
		}
		playing = !playing
		action = ''
		update()
	}
	const observer = new MutationObserver(update)
	observer.observe(root, {
		attributes: true,
		attributeFilter: [
			'data-uploading',
			'data-complete',
			'data-playing',
			'data-action-state',
		],
		childList: true,
		subtree: true,
	})
	reduced.addEventListener('change', change)
	update()
	return () => {
		audioVersion++
		observer.disconnect()
		reduced.removeEventListener('change', change)
		for (const control of controls.values()) control.stop()
		for (const node of [
			...bars,
			progress,
			...root.querySelectorAll<HTMLElement>(
				'[data-audio-icon], [data-removing-spinner], [data-complete-mark]',
			),
		])
			for (const property of ['transform', 'opacity', 'display'])
				node.style.removeProperty(property)
	}
}

// beUI's preview spring (stiffness 360, damping 32, mass .6), sampled at 60fps.
const flight = {
	duration: 500,
	easing:
		'linear(0, .0662, .203, .3439, .4731, .5783, .6696, .7429, .8008, .8461, .8829, .9099, .9307, .9467, .9591, .9685, .9758, .9814, .9856, .9889, .9915, .9935, .995, .9962, .997, .9977, .9983, .9987, .999, .9992, 1)',
}

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** The transform that puts the image over the thumbnail's box. */
function overSource(image: HTMLElement, source: HTMLElement) {
	for (const animation of image.getAnimations()) animation.cancel()
	const to = image.getBoundingClientRect(),
		from = source.getBoundingClientRect()
	if (!to.width || !to.height || !from.width) return undefined
	const x = from.x + from.width / 2 - to.x - to.width / 2,
		y = from.y + from.height / 2 - to.y - to.height / 2
	return `translate(${x}px, ${y}px) scale(${from.width / to.width}, ${from.height / to.height})`
}

/**
 * The preview image grows out of its thumbnail, which hides while the preview
 * shows. Waits a frame when the dialog has not laid the image out yet.
 */
export function flyFromThumbnail(image: HTMLElement, source: HTMLElement) {
	source.style.opacity = '0'
	const run = (tries: number) => {
		const from =
			still() || !image.isConnected ? undefined : overSource(image, source)
		if (!from && tries > 0 && !still() && !image.getBoundingClientRect().width)
			requestAnimationFrame(() => run(tries - 1))
		else if (from)
			image.animate([{ transform: from }, { transform: 'none' }], {
				...flight,
				fill: 'backwards',
			})
	}
	run(3)
}

/**
 * The preview image shrinks back onto its thumbnail, which shows again when it
 * lands. Start it in the close's own task (the dialog's `onOpenChange`) so UI
 * SDK waits for it before the dialog leaves.
 */
export function flyToThumbnail(image: HTMLElement, source: HTMLElement) {
	const to = still() ? undefined : overSource(image, source)
	// A reopen during the flight back starts a new flight: keep it hidden.
	const reveal = () => {
		if (!image.getAnimations().length) source.style.removeProperty('opacity')
	}
	if (!to) return reveal()
	image
		.animate([{ transform: 'none' }, { transform: to }], {
			...flight,
			fill: 'forwards',
		})
		.finished.then(reveal, reveal)
}
