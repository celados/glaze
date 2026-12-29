// Parameter defaults and uniform mapping adapted from Paper Shaders 0.0.80 (Apache-2.0).
// https://github.com/paper-design/shaders/tree/main/packages/shaders-react/src/shaders/dot-orbit.tsx
import {
	getShaderColorFromString,
	getShaderNoiseTexture,
	dotOrbitFragmentShader,
	ShaderFitOptions,
	type DotOrbitParams,
	type DotOrbitUniforms,
	type ShaderPreset,
	defaultPatternSizing,
} from '@paper-design/shaders'

export interface DotOrbitProps extends DotOrbitParams {
	maxPixelCount?: number
}

type DotOrbitPreset = ShaderPreset<DotOrbitParams>

export const defaultPreset: DotOrbitPreset = {
	name: 'Default',
	params: {
		...defaultPatternSizing,
		speed: 1.5,
		frame: 0,
		colorBack: '#000000',
		colors: ['#ffc96b', '#ff6200', '#ff2f00', '#421100', '#1a0000'],
		size: 1,
		sizeRange: 0,
		spreading: 1,
		stepsPerColor: 4,
	},
}

export function resolveShader({
	// Own props
	speed = defaultPreset.params.speed,
	frame = defaultPreset.params.frame,
	colorBack = defaultPreset.params.colorBack,
	colors = defaultPreset.params.colors,
	size = defaultPreset.params.size,
	sizeRange = defaultPreset.params.sizeRange,
	spreading = defaultPreset.params.spreading,
	stepsPerColor = defaultPreset.params.stepsPerColor,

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
}: DotOrbitProps) {
	const uniforms = {
		// Own uniforms
		u_colorBack: getShaderColorFromString(colorBack),
		u_colors: colors.map(getShaderColorFromString),
		u_colorsCount: colors.length,
		u_size: size,
		u_sizeRange: sizeRange,
		u_spreading: spreading,
		u_stepsPerColor: stepsPerColor,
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
	} satisfies DotOrbitUniforms
	return {
		fragmentShader: dotOrbitFragmentShader,
		uniforms,
		speed: speed,
		frame: frame,
		mipmaps: undefined,
	}
}
