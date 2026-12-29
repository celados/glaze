import type {
	BorderBeamColorVariant,
	BorderBeamSize,
} from './vendor/beam/types'

import {
	observeVisualEnvironment,
	type VisualEnvironment,
} from '../../shared/visual-environment.motion'
import { registerPulseInstance } from './vendor/beam/pulseDriver'
import {
	generateBeamCSS,
	getPulseDriverConfig,
	sizePresets,
	sizeThemePresets,
} from './vendor/beam/styles'

export type BorderBeamOptions = {
	variant?: 'rotate' | 'compact' | 'line' | 'pulse-inner' | 'pulse-outside'
	tone?: BorderBeamColorVariant
	active?: boolean
	paused?: boolean
	duration?: number
	strength?: number
	radius?: number
}
let nextId = 0
/**
 * Preserve the upstream paint engine; Glaze owns theme, visibility and
 * disposal.
 */
export function attachBorderBeam(
	element: HTMLElement,
	initial: BorderBeamOptions = {},
) {
	const id = `glaze-beam-${++nextId}`
	const sheet = document.createElement('style')
	sheet.dataset.beamStyle = id
	document.head.appendChild(sheet)
	element.dataset.beam = id
	const bloom = document.createElement('div')
	bloom.dataset.beamBloom = ''
	bloom.setAttribute('aria-hidden', 'true')
	element.appendChild(bloom)
	let options = initial
	let environment: VisualEnvironment | undefined
	let stopPulse: (() => void) | undefined
	let driverKey = ''
	let css = ''
	let destroyed = false
	const render = () => {
		if (!environment || destroyed) return
		const size: BorderBeamSize =
			options.variant === 'compact'
				? 'sm'
				: !options.variant || options.variant === 'rotate'
					? 'md'
					: options.variant
		const theme = environment.dark ? 'dark' : 'light'
		const preset = sizeThemePresets[size][theme]
		const child = element.firstElementChild
		const detected = child
			? parseFloat(getComputedStyle(child).borderTopLeftRadius)
			: 0
		const duration = Math.max(
			0.1,
			options.duration ??
				(size === 'line' ? 3.1 : size.startsWith('pulse') ? 2.3 : 1.96),
		)
		const hueRange = size === 'line' ? 13 : 30
		const staticColors = options.tone === 'mono'
		// These layered gradients and typed custom properties are the source rendering engine,
		// not a replacement border animation. Keep its output intact (docs/provenance.md).
		const nextCSS = generateBeamCSS({
			id,
			...preset,
			borderRadius:
				options.radius ??
				(detected > 0 ? detected : sizePresets[size].borderRadius),
			borderWidth: sizePresets[size].borderWidth,
			duration,
			size,
			colorVariant: options.tone ?? 'colorful',
			staticColors,
			brightness: preset.brightness ?? 1.3,
			saturation: preset.saturation,
			hueRange,
			theme,
			glowSize: 1,
		})
		if (nextCSS !== css) {
			sheet.textContent = nextCSS
			css = nextCSS
		}
		const active = options.active !== false
		const paused =
			!!options.paused || environment.reduced || !environment.visible
		element.toggleAttribute('data-active', active)
		element.toggleAttribute('data-paused', paused)
		const strength = String(Math.max(0, Math.min(1, options.strength ?? 1)))
		if (element.style.getPropertyValue('--beam-strength') !== strength)
			element.style.setProperty('--beam-strength', strength)
		// Pausing the initial fade at zero would erase the reduced-motion fallback.
		const opacity = `--beam-opacity-${id}`
		if (paused)
			element.style.setProperty(opacity, active ? '1' : '0', 'important')
		else if (element.style.getPropertyValue(opacity))
			element.style.removeProperty(opacity)
		const key = `${size}/${theme}/${duration}/${staticColors}/${active && !paused}`
		if (driverKey !== key) {
			stopPulse?.()
			stopPulse = undefined
			driverKey = key
			const config = getPulseDriverConfig(
				size,
				theme,
				duration,
				hueRange,
				staticColors,
				id,
			)
			if (active && !paused && config)
				stopPulse = registerPulseInstance(element, config)
		}
		if (size === 'pulse-outside' && child) {
			const rect = child.getBoundingClientRect()
			for (const [axis, value] of [
				['x', rect.width / 350],
				['y', rect.height / 140],
			] as const) {
				const prop = `--pulse-glow-s${axis}`
				const scale = Math.max(0.35, Math.min(4, value)).toFixed(3)
				if (element.style.getPropertyValue(prop) !== scale)
					element.style.setProperty(prop, scale)
			}
		}
	}
	const stopEnvironment = observeVisualEnvironment(element, (next) => {
		// The pulse driver itself mutates inline styles every frame; do not restart it.
		if (
			environment &&
			environment.dark === next.dark &&
			environment.reduced === next.reduced &&
			environment.visible === next.visible
		)
			return
		environment = next
		render()
	})
	const resize = new ResizeObserver(render)
	resize.observe(element)
	const children = new MutationObserver(render)
	children.observe(element, { childList: true })
	return {
		update(next: BorderBeamOptions) {
			options = next
			render()
		},
		destroy() {
			destroyed = true
			stopEnvironment()
			resize.disconnect()
			children.disconnect()
			stopPulse?.()
			sheet.remove()
			bloom.remove()
			for (const property of Array.from(element.style)) {
				if (
					property.includes(id) ||
					['--beam-strength', '--pulse-glow-sx', '--pulse-glow-sy'].includes(
						property,
					)
				)
					element.style.removeProperty(property)
			}
			delete element.dataset.beam
			element.removeAttribute('data-active')
			element.removeAttribute('data-paused')
		},
	}
}
