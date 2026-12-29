// Parameter defaults and uniform mapping adapted from Paper Shaders 0.0.80 (Apache-2.0).
// https://github.com/paper-design/shaders/tree/main/packages/shaders-react/src/shaders/static-radial-gradient.tsx
import {
	defaultObjectSizing,
	getShaderColorFromString,
	staticRadialGradientFragmentShader,
	ShaderFitOptions,
	type StaticRadialGradientParams,
	type StaticRadialGradientUniforms,
	type ShaderPreset,
} from '@paper-design/shaders'

export interface StaticRadialGradientProps extends StaticRadialGradientParams {
	maxPixelCount?: number
}

type StaticRadialGradientPreset = ShaderPreset<StaticRadialGradientParams>

export const defaultPreset: StaticRadialGradientPreset = {
	name: 'Default',
	params: {
		...defaultObjectSizing,
		scale: 1,
		speed: 0,
		frame: 0,
		colorBack: '#000000',
		colors: ['#00bbff', '#00ffe1', '#ffffff'],
		radius: 0.8,
		focalDistance: 0.99,
		focalAngle: 0,
		falloff: 0.24,
		mixing: 0.5,
		distortion: 0.0,
		distortionShift: 0,
		distortionFreq: 12,
		grainMixer: 0.0,
		grainOverlay: 0.0,
	},
}

export function resolveShader({
	// Own props
	speed = defaultPreset.params.speed,
	frame = defaultPreset.params.frame,
	colorBack = defaultPreset.params.colorBack,
	colors = defaultPreset.params.colors,
	radius = defaultPreset.params.radius,
	focalDistance = defaultPreset.params.focalDistance,
	focalAngle = defaultPreset.params.focalAngle,
	falloff = defaultPreset.params.falloff,
	grainMixer = defaultPreset.params.grainMixer,
	mixing = defaultPreset.params.mixing,
	distortion = defaultPreset.params.distortion,
	distortionShift = defaultPreset.params.distortionShift,
	distortionFreq = defaultPreset.params.distortionFreq,
	grainOverlay = defaultPreset.params.grainOverlay,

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
}: StaticRadialGradientProps) {
	const uniforms = {
		// Own uniforms
		u_colorBack: getShaderColorFromString(colorBack),
		u_colors: colors.map(getShaderColorFromString),
		u_colorsCount: colors.length,
		u_radius: radius,
		u_focalDistance: focalDistance,
		u_focalAngle: focalAngle,
		u_falloff: falloff,
		u_mixing: mixing,
		u_distortion: distortion,
		u_distortionShift: distortionShift,
		u_distortionFreq: distortionFreq,
		u_grainMixer: grainMixer,
		u_grainOverlay: grainOverlay,

		// Sizing uniforms
		u_fit: ShaderFitOptions[fit],
		u_rotation: rotation,
		u_scale: scale,
		u_offsetX: offsetX,
		u_offsetY: offsetY,
		u_originX: originX,
		u_originY: originY,
		u_worldWidth: worldWidth,
		u_worldHeight: worldHeight,
	} satisfies StaticRadialGradientUniforms
	return {
		fragmentShader: staticRadialGradientFragmentShader,
		uniforms,
		speed: speed,
		frame: frame,
		mipmaps: undefined,
	}
}
