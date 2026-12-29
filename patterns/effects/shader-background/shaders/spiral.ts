// Parameter defaults and uniform mapping adapted from Paper Shaders 0.0.80 (Apache-2.0).
// https://github.com/paper-design/shaders/tree/main/packages/shaders-react/src/shaders/spiral.tsx
import {
	defaultPatternSizing,
	getShaderColorFromString,
	ShaderFitOptions,
	spiralFragmentShader,
	type ShaderPreset,
	type SpiralParams,
	type SpiralUniforms,
} from '@paper-design/shaders'

export interface SpiralProps extends SpiralParams {
	maxPixelCount?: number
}

type SpiralPreset = ShaderPreset<SpiralParams>

export const defaultPreset: SpiralPreset = {
	name: 'Default',
	params: {
		...defaultPatternSizing,
		scale: 1,
		colorBack: '#001429',
		colorFront: '#79D1FF',
		density: 1,
		distortion: 0,
		strokeWidth: 0.5,
		strokeTaper: 0,
		strokeCap: 0,
		noise: 0,
		noiseFrequency: 0,
		softness: 0,
		speed: 1,
		frame: 0,
	},
}

export function resolveShader({
	// Own props
	speed = defaultPreset.params.speed,
	frame = defaultPreset.params.frame,
	colorBack = defaultPreset.params.colorBack,
	colorFront = defaultPreset.params.colorFront,
	density = defaultPreset.params.density,
	distortion = defaultPreset.params.distortion,
	strokeWidth = defaultPreset.params.strokeWidth,
	strokeTaper = defaultPreset.params.strokeTaper,
	strokeCap = defaultPreset.params.strokeCap,
	noiseFrequency = defaultPreset.params.noiseFrequency,
	noise = defaultPreset.params.noise,
	softness = defaultPreset.params.softness,

	// Sizing props
	fit = defaultPreset.params.fit,
	rotation = defaultPreset.params.rotation,
	scale = defaultPreset.params.scale,
	originX = defaultPreset.params.originX,
	originY = defaultPreset.params.originY,
	offsetX = defaultPreset.params.offsetX,
	offsetY = defaultPreset.params.offsetY,
	worldWidth = defaultPreset.params.worldWidth,
	worldHeight = defaultPreset.params.worldHeight,
}: SpiralProps) {
	const uniforms = {
		// Own uniforms
		u_colorBack: getShaderColorFromString(colorBack),
		u_colorFront: getShaderColorFromString(colorFront),
		u_density: density,
		u_distortion: distortion,
		u_strokeWidth: strokeWidth,
		u_strokeTaper: strokeTaper,
		u_strokeCap: strokeCap,
		u_noiseFrequency: noiseFrequency,
		u_noise: noise,
		u_softness: softness,

		// Sizing uniforms
		u_fit: ShaderFitOptions[fit],
		u_scale: scale,
		u_rotation: rotation,
		u_offsetX: offsetX,
		u_offsetY: offsetY,
		u_originX: originX,
		u_originY: originY,
		u_worldWidth: worldWidth,
		u_worldHeight: worldHeight,
	} satisfies SpiralUniforms
	return {
		fragmentShader: spiralFragmentShader,
		uniforms,
		speed: speed,
		frame: frame,
		mipmaps: undefined,
	}
}
