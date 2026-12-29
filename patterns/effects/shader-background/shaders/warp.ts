// Parameter defaults and uniform mapping adapted from Paper Shaders 0.0.80 (Apache-2.0).
// https://github.com/paper-design/shaders/tree/main/packages/shaders-react/src/shaders/warp.tsx
import {
	defaultPatternSizing,
	getShaderColorFromString,
	getShaderNoiseTexture,
	warpFragmentShader,
	ShaderFitOptions,
	type WarpParams,
	type WarpUniforms,
	type ShaderPreset,
	WarpPatterns,
} from '@paper-design/shaders'

export interface WarpProps extends WarpParams {
	maxPixelCount?: number
}

type WarpPreset = ShaderPreset<WarpParams>

export const defaultPreset: WarpPreset = {
	name: 'Default',
	params: {
		...defaultPatternSizing,
		rotation: 0,
		speed: 1,
		frame: 0,
		colors: ['#121212', '#9470ff', '#121212', '#8838ff'],
		proportion: 0.45,
		softness: 1,
		distortion: 0.25,
		swirl: 0.8,
		swirlIterations: 10,
		shapeScale: 0.1,
		shape: 'checks',
	},
}

export function resolveShader({
	// Own props
	speed = defaultPreset.params.speed,
	frame = defaultPreset.params.frame,
	colors = defaultPreset.params.colors,
	proportion = defaultPreset.params.proportion,
	softness = defaultPreset.params.softness,
	distortion = defaultPreset.params.distortion,
	swirl = defaultPreset.params.swirl,
	swirlIterations = defaultPreset.params.swirlIterations,
	shapeScale = defaultPreset.params.shapeScale,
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
}: WarpProps) {
	const uniforms = {
		// Own uniforms
		u_colors: colors.map(getShaderColorFromString),
		u_colorsCount: colors.length,
		u_proportion: proportion,
		u_softness: softness,
		u_distortion: distortion,
		u_swirl: swirl,
		u_swirlIterations: swirlIterations,
		u_shapeScale: shapeScale,
		u_shape: WarpPatterns[shape],
		u_noiseTexture: getShaderNoiseTexture(),

		// Sizing uniforms
		u_scale: scale,
		u_rotation: rotation,
		u_fit: ShaderFitOptions[fit],
		u_offsetX: offsetX,
		u_offsetY: offsetY,
		u_originX: originX,
		u_originY: originY,
		u_worldWidth: worldWidth,
		u_worldHeight: worldHeight,
	} satisfies WarpUniforms
	return {
		fragmentShader: warpFragmentShader,
		uniforms,
		speed: speed,
		frame: frame,
		mipmaps: undefined,
	}
}
