import {
	ShaderMount,
	emptyPixel,
	type ShaderMountUniforms,
} from '@paper-design/shaders'

import { resolveShaderBackground, type ShaderBackgroundOptions } from './utils'

export type ShaderBackgroundParameters = ShaderBackgroundOptions & {
	minPixelRatio?: number
	maxPixelCount?: number
	webGlContextAttributes?: WebGLContextAttributes
	onError?: (error: unknown) => void
}

// Paper's React adapter accepts image URLs as uniforms; the native mount accepts
// decoded images. Preserve that conversion without importing a React runtime.
async function processUniforms(
	input: Record<string, unknown>,
): Promise<ShaderMountUniforms> {
	const entries = await Promise.all(
		Object.entries(input).map(async ([key, value]) => {
			if (typeof value === 'string') {
				const url = new URL(value || emptyPixel, window.location.href)
				const image = new Image()
				if (url.origin !== window.location.origin)
					image.crossOrigin = 'anonymous'
				image.src = url.href
				await image.decode()
				value = image
			} else if (value instanceof HTMLImageElement) await value.decode()
			if (
				value instanceof HTMLImageElement &&
				value.naturalWidth > 0 &&
				value.naturalHeight > 0 &&
				value.naturalWidth < 1024 &&
				value.naturalHeight < 1024
			) {
				const aspect = value.naturalWidth / value.naturalHeight
				value.width = Math.round(aspect > 1 ? 1024 * aspect : 1024)
				value.height = Math.round(aspect > 1 ? 1024 : 1024 / aspect)
			}
			return [key, value] as const
		}),
	)
	return Object.fromEntries(entries) as ShaderMountUniforms
}

export function attachShaderBackground(
	element: HTMLElement,
	initial: ShaderBackgroundParameters,
) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let mount: ShaderMount | undefined
	let props = initial
	let fragment: string | undefined
	let generation = 0
	let disposed = false
	let currentSpeed = 0
	let previousFrame: number | undefined
	const releaseMount = () => {
		if (!mount) return
		const gl = mount.canvasElement.getContext('webgl2')
		mount.dispose()
		// Deleting GL resources does not release Chrome's finite context slots.
		// Variant switches create new canvases, so retire the previous context too.
		gl?.getExtension('WEBGL_lose_context')?.loseContext()
		mount = undefined
	}
	const syncSpeed = () => mount?.setSpeed(reduced.matches ? 0 : currentSpeed)
	const update = (next: ShaderBackgroundParameters) => {
		props = next
		const revision = ++generation
		const resolved = resolveShaderBackground(next)
		currentSpeed = resolved.speed
		syncSpeed()
		if (fragment !== resolved.fragmentShader) {
			releaseMount()
			fragment = resolved.fragmentShader
			previousFrame = undefined
		}
		// An image decode from an old variant/update must never mutate a newer mount.
		void processUniforms(resolved.uniforms)
			.then((uniforms) => {
				if (disposed || revision !== generation) return
				if (!mount) {
					mount = new ShaderMount(
						element,
						resolved.fragmentShader,
						uniforms,
						next.webGlContextAttributes,
						reduced.matches ? 0 : currentSpeed,
						resolved.frame,
						next.minPixelRatio,
						next.maxPixelCount,
						resolved.mipmaps,
					)
				} else {
					mount.setUniforms(uniforms)
					mount.setMinPixelRatio(next.minPixelRatio)
					mount.setMaxPixelCount(next.maxPixelCount)
					if (previousFrame !== resolved.frame) mount.setFrame(resolved.frame)
				}
				previousFrame = resolved.frame
			})
			.catch((error) => {
				if (!disposed && revision === generation) {
					if (props.onError) props.onError(error)
					else console.error('ShaderBackground failed to render', error)
				}
			})
	}
	reduced.addEventListener('change', syncSpeed)
	update(initial)
	return {
		update,
		dispose() {
			disposed = true
			generation++
			reduced.removeEventListener('change', syncSpeed)
			releaseMount()
		},
	}
}
