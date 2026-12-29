// Parameter defaults and uniform mapping adapted from Paper Shaders 0.0.80 (Apache-2.0).
// https://github.com/paper-design/shaders/tree/main/packages/shaders-react/src/shaders/dot-grid.tsx
import {
	getShaderColorFromString,
	dotGridFragmentShader,
	DotGridShapes,
	ShaderFitOptions,
	type DotGridParams,
	type DotGridUniforms,
	type ShaderPreset,
	defaultPatternSizing,
} from '@paper-design/shaders'

export interface DotGridProps extends DotGridParams {
	maxPixelCount?: number
}

type DotGridPreset = ShaderPreset<DotGridParams>

export const defaultPreset: DotGridPreset = {
	name: 'Default',
	params: {
		...defaultPatternSizing,
		colorBack: '#000000',
		colorFill: '#ffffff',
		colorStroke: '#ffaa00',
		size: 2,
		gapX: 32,
		gapY: 32,
		strokeWidth: 0,
		sizeRange: 0,
		opacityRange: 0,
		shape: 'circle',
	},
}

export function resolveShader({
	// Own props
	colorBack = defaultPreset.params.colorBack,
	colorFill = defaultPreset.params.colorFill,
	colorStroke = defaultPreset.params.colorStroke,
	size = defaultPreset.params.size,
	gapX = defaultPreset.params.gapX,
	gapY = defaultPreset.params.gapY,
	strokeWidth = defaultPreset.params.strokeWidth,
	sizeRange = defaultPreset.params.sizeRange,
	opacityRange = defaultPreset.params.opacityRange,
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
}: DotGridProps) {
	const uniforms = {
		// Own uniforms
		u_colorBack: getShaderColorFromString(colorBack),
		u_colorFill: getShaderColorFromString(colorFill),
		u_colorStroke: getShaderColorFromString(colorStroke),
		u_dotSize: size,
		u_gapX: gapX,
		u_gapY: gapY,
		u_strokeWidth: strokeWidth,
		u_sizeRange: sizeRange,
		u_opacityRange: opacityRange,
		u_shape: DotGridShapes[shape],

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
	} satisfies DotGridUniforms
	return {
		fragmentShader: dotGridFragmentShader,
		uniforms,
		speed: 0,
		frame: 0,
		mipmaps: undefined,
	}
}
