// Parameter defaults and uniform mapping adapted from Paper Shaders 0.0.80 (Apache-2.0).
// https://github.com/paper-design/shaders/tree/main/packages/shaders-react/src/shaders/water.tsx
import {
	waterFragmentShader,
	getShaderColorFromString,
	ShaderFitOptions,
	type WaterUniforms,
	type WaterParams,
	defaultObjectSizing,
	type ImageShaderPreset,
} from '@paper-design/shaders'

export interface WaterProps extends WaterParams {
	/** @deprecated use `size` instead */
	effectScale?: number
}

type WaterPreset = ImageShaderPreset<WaterParams>

export const defaultPreset: WaterPreset = {
	name: 'Default',
	params: {
		...defaultObjectSizing,
		scale: 0.8,
		speed: 1,
		frame: 0,
		colorBack: '#909090',
		colorHighlight: '#ffffff',
		highlights: 0.07,
		layering: 0.5,
		edges: 0.8,
		waves: 0.3,
		caustic: 0.1,
		size: 1,
	},
}

export function resolveShader({
	// Own props
	speed = defaultPreset.params.speed,
	frame = defaultPreset.params.frame,
	colorBack = defaultPreset.params.colorBack,
	colorHighlight = defaultPreset.params.colorHighlight,
	image = '',
	highlights = defaultPreset.params.highlights,
	layering = defaultPreset.params.layering,
	waves = defaultPreset.params.waves,
	edges = defaultPreset.params.edges,
	caustic = defaultPreset.params.caustic,

	// `effectScale` was deprecated in favor of `size`
	// (it was a reverse value by mistake, so we took the opportunity to rename the param too)
	// oxlint-disable-next-line typescript/no-deprecated -- upstream shader parameter kept for parity with the paper-design source
	effectScale,
	size = effectScale === undefined
		? defaultPreset.params.size
		: 10 / 9 / effectScale - 1 / 9,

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
}: WaterProps) {
	const uniforms = {
		// Own uniforms
		u_image: image,
		u_colorBack: getShaderColorFromString(colorBack),
		u_colorHighlight: getShaderColorFromString(colorHighlight),
		u_highlights: highlights,
		u_layering: layering,
		u_waves: waves,
		u_edges: edges,
		u_caustic: caustic,
		u_size: size,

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
	} satisfies WaterUniforms
	return {
		fragmentShader: waterFragmentShader,
		uniforms,
		speed: speed,
		frame: frame,
		mipmaps: ['u_image'],
	}
}
