// Parameter defaults and uniform mapping adapted from Paper Shaders 0.0.80 (Apache-2.0).
// https://github.com/paper-design/shaders/tree/main/packages/shaders-react/src/shaders/waves.tsx
import {
	defaultPatternSizing,
	getShaderColorFromString,
	wavesFragmentShader,
	ShaderFitOptions,
	type WavesParams,
	type WavesUniforms,
	type ShaderPreset,
} from '@paper-design/shaders'

export interface WavesProps extends WavesParams {
	maxPixelCount?: number
}

type WavesPreset = ShaderPreset<WavesParams>

export const defaultPreset: WavesPreset = {
	name: 'Default',
	params: {
		...defaultPatternSizing,
		scale: 0.6,
		colorFront: '#ffbb00',
		colorBack: '#000000',
		shape: 0,
		frequency: 0.5,
		amplitude: 0.5,
		spacing: 1.2,
		proportion: 0.1,
		softness: 0,
	},
}

export function resolveShader({
	// Own props
	colorFront = defaultPreset.params.colorFront,
	colorBack = defaultPreset.params.colorBack,
	shape = defaultPreset.params.shape,
	frequency = defaultPreset.params.frequency,
	amplitude = defaultPreset.params.amplitude,
	spacing = defaultPreset.params.spacing,
	proportion = defaultPreset.params.proportion,
	softness = defaultPreset.params.softness,

	// Sizing props
	fit = defaultPreset.params.fit,
	scale = defaultPreset.params.scale,
	rotation = defaultPreset.params.rotation,
	offsetX = defaultPreset.params.offsetX,
	offsetY = defaultPreset.params.offsetY,
	originX = defaultPreset.params.originX,
	originY = defaultPreset.params.originY,
	worldWidth = defaultPreset.params.worldWidth,
	worldHeight = defaultPreset.params.worldHeight,
}: WavesProps) {
	const uniforms = {
		// Own uniforms
		u_colorFront: getShaderColorFromString(colorFront),
		u_colorBack: getShaderColorFromString(colorBack),
		u_shape: shape,
		u_frequency: frequency,
		u_amplitude: amplitude,
		u_spacing: spacing,
		u_proportion: proportion,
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
	} satisfies WavesUniforms
	return {
		fragmentShader: wavesFragmentShader,
		uniforms,
		speed: 0,
		frame: 0,
		mipmaps: undefined,
	}
}
