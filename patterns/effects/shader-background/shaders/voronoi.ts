// Parameter defaults and uniform mapping adapted from Paper Shaders 0.0.80 (Apache-2.0).
// https://github.com/paper-design/shaders/tree/main/packages/shaders-react/src/shaders/voronoi.tsx
import {
	defaultPatternSizing,
	getShaderColorFromString,
	getShaderNoiseTexture,
	voronoiFragmentShader,
	ShaderFitOptions,
	type VoronoiParams,
	type VoronoiUniforms,
	type ShaderPreset,
} from '@paper-design/shaders'

export interface VoronoiProps extends VoronoiParams {
	maxPixelCount?: number
}

type VoronoiPreset = ShaderPreset<VoronoiParams>

export const defaultPreset: VoronoiPreset = {
	name: 'Default',
	params: {
		...defaultPatternSizing,
		speed: 0.5,
		frame: 0,
		colors: ['#ff8247', '#ffe53d'],
		stepsPerColor: 3,
		colorGlow: '#ffffff',
		colorGap: '#2e0000',
		distortion: 0.4,
		gap: 0.04,
		glow: 0,
		scale: 0.5,
	},
}

export function resolveShader({
	// Own props
	speed = defaultPreset.params.speed,
	frame = defaultPreset.params.frame,
	colors = defaultPreset.params.colors,
	stepsPerColor = defaultPreset.params.stepsPerColor,
	colorGlow = defaultPreset.params.colorGlow,
	colorGap = defaultPreset.params.colorGap,
	distortion = defaultPreset.params.distortion,
	gap = defaultPreset.params.gap,
	glow = defaultPreset.params.glow,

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
}: VoronoiProps) {
	const uniforms = {
		// Own uniforms
		u_colors: colors.map(getShaderColorFromString),
		u_colorsCount: colors.length,
		u_stepsPerColor: stepsPerColor,
		u_colorGlow: getShaderColorFromString(colorGlow),
		u_colorGap: getShaderColorFromString(colorGap),
		u_distortion: distortion,
		u_gap: gap,
		u_glow: glow,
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
	} satisfies VoronoiUniforms
	return {
		fragmentShader: voronoiFragmentShader,
		uniforms,
		speed: speed,
		frame: frame,
		mipmaps: undefined,
	}
}
