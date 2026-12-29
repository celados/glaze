// Parameter defaults and uniform mapping adapted from Paper Shaders 0.0.80 (Apache-2.0).
// https://github.com/paper-design/shaders/tree/main/packages/shaders-react/src/shaders/neuro-noise.tsx
import {
	defaultPatternSizing,
	getShaderColorFromString,
	neuroNoiseFragmentShader,
	ShaderFitOptions,
	type NeuroNoiseParams,
	type NeuroNoiseUniforms,
	type ShaderPreset,
} from '@paper-design/shaders'

export interface NeuroNoiseProps extends NeuroNoiseParams {
	maxPixelCount?: number
}

type NeuroNoisePreset = ShaderPreset<NeuroNoiseParams>

export const defaultPreset: NeuroNoisePreset = {
	name: 'Default',
	params: {
		...defaultPatternSizing,
		speed: 1,
		frame: 0,
		colorFront: '#ffffff',
		colorMid: '#47a6ff',
		colorBack: '#000000',
		brightness: 0.05,
		contrast: 0.3,
	},
}

export function resolveShader({
	// Own props
	speed = defaultPreset.params.speed,
	frame = defaultPreset.params.frame,
	colorFront = defaultPreset.params.colorFront,
	colorMid = defaultPreset.params.colorMid,
	colorBack = defaultPreset.params.colorBack,
	brightness = defaultPreset.params.brightness,
	contrast = defaultPreset.params.contrast,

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
}: NeuroNoiseProps) {
	const uniforms = {
		// Own uniforms
		u_colorFront: getShaderColorFromString(colorFront),
		u_colorMid: getShaderColorFromString(colorMid),
		u_colorBack: getShaderColorFromString(colorBack),
		u_brightness: brightness,
		u_contrast: contrast,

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
	} satisfies NeuroNoiseUniforms
	return {
		fragmentShader: neuroNoiseFragmentShader,
		uniforms,
		speed: speed,
		frame: frame,
		mipmaps: undefined,
	}
}
