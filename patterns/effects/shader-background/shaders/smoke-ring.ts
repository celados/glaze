// Parameter defaults and uniform mapping adapted from Paper Shaders 0.0.80 (Apache-2.0).
// https://github.com/paper-design/shaders/tree/main/packages/shaders-react/src/shaders/smoke-ring.tsx
import {
	defaultObjectSizing,
	getShaderColorFromString,
	getShaderNoiseTexture,
	smokeRingFragmentShader,
	ShaderFitOptions,
	type ShaderPreset,
	type SmokeRingParams,
	type SmokeRingUniforms,
} from '@paper-design/shaders'

export interface SmokeRingProps extends SmokeRingParams {
	maxPixelCount?: number
}

type SmokeRingPreset = ShaderPreset<SmokeRingParams>

export const defaultPreset: SmokeRingPreset = {
	name: 'Default',
	params: {
		...defaultObjectSizing,
		speed: 0.5,
		frame: 0,
		colorBack: '#000000',
		colors: ['#ffffff'],
		noiseScale: 3,
		noiseIterations: 8,
		radius: 0.25,
		thickness: 0.65,
		innerShape: 0.7,
		scale: 0.8,
	},
}

export function resolveShader({
	// Own props
	speed = defaultPreset.params.speed,
	frame = defaultPreset.params.frame,
	colorBack = defaultPreset.params.colorBack,
	colors = defaultPreset.params.colors,
	noiseScale = defaultPreset.params.noiseScale,
	thickness = defaultPreset.params.thickness,
	radius = defaultPreset.params.radius,
	innerShape = defaultPreset.params.innerShape,
	noiseIterations = defaultPreset.params.noiseIterations,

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
}: SmokeRingProps) {
	const uniforms = {
		// Own uniforms
		u_colorBack: getShaderColorFromString(colorBack),
		u_colors: colors.map(getShaderColorFromString),
		u_colorsCount: colors.length,
		u_noiseScale: noiseScale,
		u_thickness: thickness,
		u_radius: radius,
		u_innerShape: innerShape,
		u_noiseIterations: noiseIterations,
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
	} satisfies SmokeRingUniforms
	return {
		fragmentShader: smokeRingFragmentShader,
		uniforms,
		speed: speed,
		frame: frame,
		mipmaps: undefined,
	}
}
