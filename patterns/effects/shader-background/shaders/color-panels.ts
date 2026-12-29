// Parameter defaults and uniform mapping adapted from Paper Shaders 0.0.80 (Apache-2.0).
// https://github.com/paper-design/shaders/tree/main/packages/shaders-react/src/shaders/color-panels.tsx
import {
	getShaderColorFromString,
	colorPanelsFragmentShader,
	ShaderFitOptions,
	type ColorPanelsUniforms,
	type ColorPanelsParams,
	type ShaderPreset,
	defaultObjectSizing,
} from '@paper-design/shaders'

export interface ColorPanelsProps extends ColorPanelsParams {
	maxPixelCount?: number
}

type ColorPanelsPreset = ShaderPreset<ColorPanelsParams>

export const defaultPreset: ColorPanelsPreset = {
	name: 'Default',
	params: {
		...defaultObjectSizing,
		speed: 0.5,
		frame: 0,
		colors: [
			'#ff9d00',
			'#fd4f30',
			'#809bff',
			'#6d2eff',
			'#333aff',
			'#f15cff',
			'#ffd557',
		],
		colorBack: '#000000',
		angle1: 0,
		angle2: 0,
		length: 1.1,
		edges: false,
		blur: 0,
		fadeIn: 1,
		fadeOut: 0.3,
		gradient: 0,
		density: 3,
		scale: 0.8,
	},
}

export function resolveShader({
	// Own props
	speed = defaultPreset.params.speed,
	frame = defaultPreset.params.frame,
	colors = defaultPreset.params.colors,
	colorBack = defaultPreset.params.colorBack,
	angle1 = defaultPreset.params.angle1,
	angle2 = defaultPreset.params.angle2,
	length = defaultPreset.params.length,
	edges = defaultPreset.params.edges,
	blur = defaultPreset.params.blur,
	fadeIn = defaultPreset.params.fadeIn,
	fadeOut = defaultPreset.params.fadeOut,
	density = defaultPreset.params.density,
	gradient = defaultPreset.params.gradient,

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
}: ColorPanelsProps) {
	const uniforms = {
		// Own uniforms
		u_colors: colors.map(getShaderColorFromString),
		u_colorsCount: colors.length,
		u_colorBack: getShaderColorFromString(colorBack),
		u_angle1: angle1,
		u_angle2: angle2,
		u_length: length,
		u_edges: edges,
		u_blur: blur,
		u_fadeIn: fadeIn,
		u_fadeOut: fadeOut,
		u_density: density,
		u_gradient: gradient,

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
	} satisfies ColorPanelsUniforms
	return {
		fragmentShader: colorPanelsFragmentShader,
		uniforms,
		speed: speed,
		frame: frame,
		mipmaps: undefined,
	}
}
