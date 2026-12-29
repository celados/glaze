// Parameter defaults and uniform mapping adapted from Paper Shaders 0.0.80 (Apache-2.0).
// https://github.com/paper-design/shaders/tree/main/packages/shaders-react/src/shaders/swirl.tsx
import {
	defaultObjectSizing,
	getShaderColorFromString,
	ShaderFitOptions,
	swirlFragmentShader,
	type ShaderPreset,
	type SwirlParams,
	type SwirlUniforms,
} from '@paper-design/shaders'

export interface SwirlProps extends SwirlParams {
	maxPixelCount?: number
}

type SwirlPreset = ShaderPreset<SwirlParams>

export const defaultPreset: SwirlPreset = {
	name: 'Default',
	params: {
		...defaultObjectSizing,
		speed: 0.32,
		frame: 0,
		colorBack: '#330000',
		colors: ['#ffd1d1', '#ff8a8a', '#660000'],
		bandCount: 4,
		twist: 0.1,
		center: 0.2,
		proportion: 0.5,
		softness: 0,
		noiseFrequency: 0.4,
		noise: 0.2,
	},
}

export function resolveShader({
	// Own props
	speed = defaultPreset.params.speed,
	frame = defaultPreset.params.frame,
	colorBack = defaultPreset.params.colorBack,
	colors = defaultPreset.params.colors,
	bandCount = defaultPreset.params.bandCount,
	twist = defaultPreset.params.twist,
	center = defaultPreset.params.center,
	proportion = defaultPreset.params.proportion,
	softness = defaultPreset.params.softness,
	noiseFrequency = defaultPreset.params.noiseFrequency,
	noise = defaultPreset.params.noise,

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
}: SwirlProps) {
	const uniforms = {
		// Own uniforms
		u_colorBack: getShaderColorFromString(colorBack),
		u_colors: colors.map(getShaderColorFromString),
		u_colorsCount: colors.length,
		u_bandCount: bandCount,
		u_twist: twist,
		u_center: center,
		u_proportion: proportion,
		u_softness: softness,
		u_noiseFrequency: noiseFrequency,
		u_noise: noise,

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
	} satisfies SwirlUniforms
	return {
		fragmentShader: swirlFragmentShader,
		uniforms,
		speed: speed,
		frame: frame,
		mipmaps: undefined,
	}
}
