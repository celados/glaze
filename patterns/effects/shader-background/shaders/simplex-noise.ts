// Parameter defaults and uniform mapping adapted from Paper Shaders 0.0.80 (Apache-2.0).
// https://github.com/paper-design/shaders/tree/main/packages/shaders-react/src/shaders/simplex-noise.tsx
import {
	getShaderColorFromString,
	simplexNoiseFragmentShader,
	ShaderFitOptions,
	type SimplexNoiseUniforms,
	type SimplexNoiseParams,
	type ShaderPreset,
	defaultPatternSizing,
} from '@paper-design/shaders'

export interface SimplexNoiseProps extends SimplexNoiseParams {
	maxPixelCount?: number
}

type SimplexNoisePreset = ShaderPreset<SimplexNoiseParams>

export const defaultPreset: SimplexNoisePreset = {
	name: 'Default',
	params: {
		...defaultPatternSizing,
		scale: 0.6,
		speed: 0.5,
		frame: 0,
		colors: ['#4449CF', '#FFD1E0', '#F94446', '#FFD36B', '#FFFFFF'],
		stepsPerColor: 2,
		softness: 0,
	},
}

export function resolveShader({
	// Own props
	speed = defaultPreset.params.speed,
	frame = defaultPreset.params.frame,
	colors = defaultPreset.params.colors,
	stepsPerColor = defaultPreset.params.stepsPerColor,
	softness = defaultPreset.params.softness,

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
}: SimplexNoiseProps) {
	const uniforms = {
		// Own uniforms
		u_colors: colors.map(getShaderColorFromString),
		u_colorsCount: colors.length,
		u_stepsPerColor: stepsPerColor,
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
	} satisfies SimplexNoiseUniforms
	return {
		fragmentShader: simplexNoiseFragmentShader,
		uniforms,
		speed: speed,
		frame: frame,
		mipmaps: undefined,
	}
}
