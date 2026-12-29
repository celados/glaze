// Parameter defaults and uniform mapping adapted from Paper Shaders 0.0.80 (Apache-2.0).
// https://github.com/paper-design/shaders/tree/main/packages/shaders-react/src/shaders/god-rays.tsx
import {
	defaultObjectSizing,
	getShaderNoiseTexture,
	getShaderColorFromString,
	godRaysFragmentShader,
	ShaderFitOptions,
	type GodRaysParams,
	type GodRaysUniforms,
	type ShaderPreset,
} from '@paper-design/shaders'

export interface GodRaysProps extends GodRaysParams {
	maxPixelCount?: number
}

type GodRaysPreset = ShaderPreset<GodRaysParams>

export const defaultPreset: GodRaysPreset = {
	name: 'Default',
	params: {
		...defaultObjectSizing,
		offsetX: 0,
		offsetY: -0.55,
		colorBack: '#000000',
		colorBloom: '#0000ff',
		colors: ['#a600ff6e', '#6200fff0', '#ffffff', '#33fff5'],
		density: 0.3,
		spotty: 0.3,
		midIntensity: 0.4,
		midSize: 0.2,
		intensity: 0.8,
		bloom: 0.4,
		speed: 0.75,
		frame: 0,
	},
}

export function resolveShader({
	// Own props
	speed = defaultPreset.params.speed,
	frame = defaultPreset.params.frame,
	colorBloom = defaultPreset.params.colorBloom,
	colorBack = defaultPreset.params.colorBack,
	colors = defaultPreset.params.colors,
	density = defaultPreset.params.density,
	spotty = defaultPreset.params.spotty,
	midIntensity = defaultPreset.params.midIntensity,
	midSize = defaultPreset.params.midSize,
	intensity = defaultPreset.params.intensity,
	bloom = defaultPreset.params.bloom,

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
}: GodRaysProps) {
	const uniforms = {
		// Own uniforms
		u_colorBloom: getShaderColorFromString(colorBloom),
		u_colorBack: getShaderColorFromString(colorBack),
		u_colors: colors.map(getShaderColorFromString),
		u_colorsCount: colors.length,
		u_density: density,
		u_spotty: spotty,
		u_midIntensity: midIntensity,
		u_midSize: midSize,
		u_intensity: intensity,
		u_bloom: bloom,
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
	} satisfies GodRaysUniforms
	return {
		fragmentShader: godRaysFragmentShader,
		uniforms,
		speed: speed,
		frame: frame,
		mipmaps: undefined,
	}
}
