// Parameter defaults and uniform mapping adapted from Paper Shaders 0.0.80 (Apache-2.0).
// https://github.com/paper-design/shaders/tree/main/packages/shaders-react/src/shaders/grain-gradient.tsx
import {
	getShaderColorFromString,
	getShaderNoiseTexture,
	grainGradientFragmentShader,
	ShaderFitOptions,
	type GrainGradientUniforms,
	type GrainGradientParams,
	type ShaderPreset,
	defaultObjectSizing,
	GrainGradientShapes,
} from '@paper-design/shaders'

export interface GrainGradientProps extends GrainGradientParams {
	maxPixelCount?: number
}

type GrainGradientPreset = ShaderPreset<GrainGradientParams>

export const defaultPreset: GrainGradientPreset = {
	name: 'Default',
	params: {
		...defaultObjectSizing,
		speed: 1,
		frame: 0,
		colorBack: '#000000',
		colors: ['#7300ff', '#eba8ff', '#00bfff', '#2a00ff'],
		softness: 0.5,
		intensity: 0.5,
		noise: 0.25,
		shape: 'corners',
	},
}

export function resolveShader({
	// Own props
	speed = defaultPreset.params.speed,
	frame = defaultPreset.params.frame,
	colorBack = defaultPreset.params.colorBack,
	colors = defaultPreset.params.colors,
	softness = defaultPreset.params.softness,
	intensity = defaultPreset.params.intensity,
	noise = defaultPreset.params.noise,
	shape = defaultPreset.params.shape,

	// Sizing props
	fit = defaultPreset.params.fit,
	scale = defaultPreset.params.scale,
	rotation = defaultPreset.params.rotation,
	originX = defaultPreset.params.originX,
	originY = defaultPreset.params.originY,
	offsetX = defaultPreset.params.offsetX,
	offsetY = defaultPreset.params.offsetY,
	worldWidth = defaultPreset.params.worldWidth,
	worldHeight = defaultPreset.params.worldHeight,
}: GrainGradientProps) {
	const uniforms = {
		// Own uniforms
		u_colorBack: getShaderColorFromString(colorBack),
		u_colors: colors.map(getShaderColorFromString),
		u_colorsCount: colors.length,
		u_softness: softness,
		u_intensity: intensity,
		u_noise: noise,
		u_shape: GrainGradientShapes[shape],
		u_noiseTexture: getShaderNoiseTexture(),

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
	} satisfies GrainGradientUniforms
	return {
		fragmentShader: grainGradientFragmentShader,
		uniforms,
		speed: speed,
		frame: frame,
		mipmaps: undefined,
	}
}
