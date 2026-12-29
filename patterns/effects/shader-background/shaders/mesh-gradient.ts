// Parameter defaults and uniform mapping adapted from Paper Shaders 0.0.80 (Apache-2.0).
// https://github.com/paper-design/shaders/tree/main/packages/shaders-react/src/shaders/mesh-gradient.tsx
import {
	defaultObjectSizing,
	getShaderColorFromString,
	meshGradientFragmentShader,
	ShaderFitOptions,
	type MeshGradientParams,
	type MeshGradientUniforms,
	type ShaderPreset,
} from '@paper-design/shaders'

export interface MeshGradientProps extends MeshGradientParams {
	maxPixelCount?: number
}

type MeshGradientPreset = ShaderPreset<MeshGradientParams>

export const defaultPreset: MeshGradientPreset = {
	name: 'Default',
	params: {
		...defaultObjectSizing,
		speed: 1,
		frame: 0,
		colors: ['#e0eaff', '#241d9a', '#f75092', '#9f50d3'],
		distortion: 0.8,
		swirl: 0.1,
		grainMixer: 0,
		grainOverlay: 0,
	},
}

export function resolveShader({
	// Own props
	speed = defaultPreset.params.speed,
	frame = defaultPreset.params.frame,
	colors = defaultPreset.params.colors,
	distortion = defaultPreset.params.distortion,
	swirl = defaultPreset.params.swirl,
	grainMixer = defaultPreset.params.grainMixer,
	grainOverlay = defaultPreset.params.grainOverlay,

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
}: MeshGradientProps) {
	const uniforms = {
		// Own uniforms
		u_colors: colors.map(getShaderColorFromString),
		u_colorsCount: colors.length,
		u_distortion: distortion,
		u_swirl: swirl,
		u_grainMixer: grainMixer,
		u_grainOverlay: grainOverlay,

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
	} satisfies MeshGradientUniforms
	return {
		fragmentShader: meshGradientFragmentShader,
		uniforms,
		speed: speed,
		frame: frame,
		mipmaps: undefined,
	}
}
