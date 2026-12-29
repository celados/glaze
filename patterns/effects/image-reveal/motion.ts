import {
	observeVisualEnvironment,
	type VisualEnvironment,
} from '../../shared/visual-environment.motion'
import {
	createInstance,
	destroyInstance,
	renderInstanceOnce,
	setInstancePaused,
	setInstancePreset,
	setInstanceVisible,
	updateInstanceSize,
	type Instance,
} from './vendor/image/engine/renderer'
import { createReveal, loadImage } from './vendor/image/engine/reveal'
import { PRESETS, type PresetName } from './vendor/image/presets'
export type ImageRevealPreset = 'organic' | 'mechanic' | 'sweep'
export type ImageRevealOptions = {
	src?: string
	loading?: boolean
	preset?: ImageRevealPreset
	paused?: boolean
	onError?: (error: Error) => void
}
const presets: Record<ImageRevealPreset, PresetName> = {
	organic: 'pixels-organic',
	mechanic: 'pixels-mechanic',
	sweep: 'sweep-gradient',
}

let hardwareWebGL: boolean | undefined
/**
 * Whether WebGL is GPU accelerated. Software rasterizers (SwiftShader,
 * llvmpipe: GPU-less CI, VMs, browsers with acceleration off) run the reveal
 * shader on the CPU, and the renderer's first frame then blocks the main thread
 * for tens of seconds. The effect is decoration, so those
 * environments keep the native image instead. `failIfMajorPerformanceCaveat` is
 * the platform's own signal; the renderer string is a second opinion for
 * browsers that report software GL without flagging it.
 */
function hasHardwareWebGL() {
	if (hardwareWebGL !== undefined) return hardwareWebGL
	const gl = document
		.createElement('canvas')
		.getContext('webgl2', { failIfMajorPerformanceCaveat: true })
	if (!gl) return (hardwareWebGL = false)
	const info = gl.getExtension('WEBGL_debug_renderer_info')
	const renderer = info
		? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
		: ''
	gl.getExtension('WEBGL_lose_context')?.loseContext()
	return (hardwareWebGL =
		!/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer))
}

export function attachImageReveal(
	root: HTMLElement,
	initial: ImageRevealOptions = {},
) {
	const shader = root.querySelector<HTMLCanvasElement>('[data-image-shader]')!
	const overlay = root.querySelector<HTMLCanvasElement>('[data-image-overlay]')!
	const image = root.querySelector<HTMLImageElement>('img')!
	const label = root.querySelector<HTMLElement>('[data-image-label]')!
	let options = initial
	let instance: Instance | undefined
	let environment: VisualEnvironment = {
		dark: false,
		reduced: false,
		visible: true,
	}
	let generation = 0
	let loaded: HTMLImageElement | undefined
	let currentSource: string | undefined
	let settled = false
	let failed = false
	let unavailable = false
	const state = (value: string) => {
		root.dataset.status = value
		root.setAttribute(
			'aria-busy',
			String(value === 'loading' || value === 'revealing'),
		)
		label.hidden =
			value === 'ready' ||
			value === 'revealing' ||
			(!!instance && value !== 'error')
		label.style.display = label.hidden ? 'none' : 'grid'
		label.textContent =
			value === 'error' ? 'Image unavailable' : 'Generating image…'
		image.style.visibility = value === 'ready' ? 'visible' : 'hidden'
	}
	const preset = () =>
		PRESETS[presets[options.preset ?? 'organic']].modes[
			environment.dark ? 'dark' : 'light'
		]
	const sync = () => {
		const still = environment.reduced || unavailable
		shader.hidden = overlay.hidden = still || failed || settled
		if (instance) {
			setInstancePreset(instance, preset())
			setInstanceVisible(instance, environment.visible)
			setInstancePaused(
				instance,
				still || !!options.paused || settled || failed,
			)
		}
		if (failed) state('error')
		else if (still && loaded && !options.loading) {
			settled = true
			state('ready')
		} else if (settled) state('ready')
	}
	const reveal = () => {
		if (!loaded || options.loading) return
		if (!instance || environment.reduced) {
			settled = true
			state('ready')
			sync()
			return
		}
		state('revealing')
		instance.reveal!.startReveal({
			image: loaded,
			cssWidth: root.clientWidth,
			cssHeight: root.clientHeight,
			onRevealComplete: () => {
				settled = true
				state('ready')
				sync()
			},
		})
		sync()
	}
	const resize = () => {
		if (!instance) return
		updateInstanceSize(
			instance,
			Math.max(1, root.clientWidth),
			Math.max(1, root.clientHeight),
		)
		if (!settled) renderInstanceOnce(instance)
	}
	const stop = observeVisualEnvironment(root, (next) => {
		const wasReduced = environment.reduced
		environment = next
		sync()
		if (next.reduced && !wasReduced && loaded && !options.loading) reveal()
		if (instance && !settled && next.visible) renderInstanceOnce(instance)
	})
	// WebGL is an enhancement: a real image and explicit loading/error state remain usable without it.
	try {
		if (!hasHardwareWebGL()) throw new Error('No hardware WebGL')
		instance = createInstance({
			canvas: shader,
			cssWidth: Math.max(1, root.clientWidth),
			cssHeight: Math.max(1, root.clientHeight),
			preset: preset(),
		})
		instance.reveal = createReveal({
			canvas: overlay,
			shaderCanvas: shader,
			cssWidth: root.clientWidth,
			cssHeight: root.clientHeight,
		})
	} catch {
		if (instance) destroyInstance(instance)
		instance = undefined
		unavailable = true
	}
	root.dataset.imageRenderer = instance ? 'webgl' : 'static'
	const observer = new ResizeObserver(resize)
	observer.observe(root)
	const update = (next: ImageRevealOptions) => {
		const wasLoading = options.loading
		options = next
		if (next.src !== currentSource || (next.loading && !wasLoading)) {
			currentSource = next.src
			const ticket = ++generation
			loaded = undefined
			failed = false
			settled = false
			instance?.reveal?.clear()
			state('loading')
			if (next.src)
				loadImage(next.src).then(
					(result) => {
						// A replaced source or an unmounted owner must never complete an obsolete reveal.
						if (ticket !== generation) return
						loaded = result
						reveal()
					},
					(error: Error) => {
						if (ticket !== generation) return
						failed = true
						sync()
						options.onError?.(error)
					},
				)
		} else if (wasLoading && !next.loading) reveal()
		sync()
	}
	state('loading')
	update(initial)
	return {
		update,
		destroy() {
			generation++
			stop()
			observer.disconnect()
			if (instance) destroyInstance(instance)
		},
	}
}
