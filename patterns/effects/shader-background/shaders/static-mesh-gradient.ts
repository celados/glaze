// Parameter defaults and uniform mapping adapted from Paper Shaders 0.0.80 (Apache-2.0).
// https://github.com/paper-design/shaders/tree/main/packages/shaders-react/src/shaders/static-mesh-gradient.tsx
import {
	defaultObjectSizing,
	getShaderColorFromString,
	staticMeshGradientFragmentShader,
	ShaderFitOptions,
	type StaticMeshGradientParams,
	type StaticMeshGradientUniforms,
	type ShaderPreset,
} from '@paper-design/shaders'

export interface StaticMeshGradientProps extends StaticMeshGradientParams {
	maxPixelCount?: number
}

type StaticMeshGradientPreset = ShaderPreset<StaticMeshGradientParams>

export const defaultPreset: StaticMeshGradientPreset = {
	name: 'Default',
	params: {
		...defaultObjectSizing,
		rotation: 270,
		speed: 0,
		frame: 0,
		colors: ['#ffad0a', '#6200ff', '#e2a3ff', '#ff99fd'],
		positions: 2,
		waveX: 1.0,
		waveXShift: 0.6,
		waveY: 1.0,
		waveYShift: 0.21,
		mixing: 0.93,
		grainMixer: 0.0,
		grainOverlay: 0.0,
	},
}

export function resolveShader({
	// Own props
	speed = defaultPreset.params.speed,
	frame = defaultPreset.params.frame,
	colors = defaultPreset.params.colors,
	positions = defaultPreset.params.positions,
	waveX = defaultPreset.params.waveX,
	waveXShift = defaultPreset.params.waveXShift,
	waveY = defaultPreset.params.waveY,
	waveYShift = defaultPreset.params.waveYShift,
	mixing = defaultPreset.params.mixing,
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
}: StaticMeshGradientProps) {
	const uniforms = {
		// Own uniforms
		u_colors: colors.map(getShaderColorFromString),
		u_colorsCount: colors.length,
		u_positions: positions,
		u_waveX: waveX,
		u_waveXShift: waveXShift,
		u_waveY: waveY,
		u_waveYShift: waveYShift,
		u_mixing: mixing,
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
	} satisfies StaticMeshGradientUniforms
	return {
		fragmentShader: staticMeshGradientFragmentShader,
		uniforms,
		speed: speed,
		frame: frame,
		mipmaps: undefined,
	}
}
