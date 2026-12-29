// Parameter defaults and uniform mapping adapted from Paper Shaders 0.0.80 (Apache-2.0).
// https://github.com/paper-design/shaders/tree/main/packages/shaders-react/src/shaders/metaballs.tsx
import {
	defaultObjectSizing,
	getShaderColorFromString,
	getShaderNoiseTexture,
	metaballsFragmentShader,
	ShaderFitOptions,
	type MetaballsParams,
	type MetaballsUniforms,
	type ShaderPreset,
} from '@paper-design/shaders'

export interface MetaballsProps extends MetaballsParams {
	maxPixelCount?: number
}

type MetaballsPreset = ShaderPreset<MetaballsParams>

export const defaultPreset: MetaballsPreset = {
	name: 'Default',
	params: {
		...defaultObjectSizing,
		scale: 1,
		speed: 1,
		frame: 0,
		colorBack: '#000000',
		colors: ['#6e33cc', '#ff5500', '#ffc105', '#ffc800', '#f585ff'],
		count: 10,
		size: 0.83,
	},
}

export function resolveShader({
	// Own props
	speed = defaultPreset.params.speed,
	frame = defaultPreset.params.frame,
	colorBack = defaultPreset.params.colorBack,
	colors = defaultPreset.params.colors,
	size = defaultPreset.params.size,
	count = defaultPreset.params.count,

	// Sizing props
	fit = defaultPreset.params.fit,
	rotation = defaultPreset.params.rotation,
	scale = defaultPreset.params.scale,
	originX = defaultPreset.params.originX,
	originY = defaultPreset.params.originY,
	offsetX = defaultPreset.params.offsetX,
	offsetY = defaultPreset.params.offsetY,
	worldWidth = defaultPreset.params.worldWidth,
	worldHeight = defaultPreset.params.worldHeight,
}: MetaballsProps) {
	const uniforms = {
		// Own uniforms
		u_colorBack: getShaderColorFromString(colorBack),
		u_colors: colors.map(getShaderColorFromString),
		u_colorsCount: colors.length,
		u_size: size,
		u_count: count,
		u_noiseTexture: getShaderNoiseTexture(),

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
	} satisfies MetaballsUniforms
	return {
		fragmentShader: metaballsFragmentShader,
		uniforms,
		speed: speed,
		frame: frame,
		mipmaps: undefined,
	}
}
