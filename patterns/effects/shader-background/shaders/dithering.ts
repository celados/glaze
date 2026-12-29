// Parameter defaults and uniform mapping adapted from Paper Shaders 0.0.80 (Apache-2.0).
// https://github.com/paper-design/shaders/tree/main/packages/shaders-react/src/shaders/dithering.tsx
import {
	getShaderColorFromString,
	ditheringFragmentShader,
	ShaderFitOptions,
	type DitheringUniforms,
	type DitheringParams,
	type ShaderPreset,
	defaultPatternSizing,
	DitheringTypes,
} from '@paper-design/shaders'
import { DitheringShapes } from '@paper-design/shaders'

export interface DitheringProps extends DitheringParams {
	/** @deprecated use `size` instead */
	pxSize?: number
}

type DitheringPreset = ShaderPreset<DitheringParams>

export const defaultPreset: DitheringPreset = {
	name: 'Default',
	params: {
		...defaultPatternSizing,
		speed: 1,
		frame: 0,
		scale: 0.6,
		colorBack: '#000000',
		colorFront: '#00b2ff',
		shape: 'sphere',
		type: '4x4',
		size: 2,
	},
} as const

export function resolveShader({
	// Own props
	speed = defaultPreset.params.speed,
	frame = defaultPreset.params.frame,
	colorBack = defaultPreset.params.colorBack,
	colorFront = defaultPreset.params.colorFront,
	shape = defaultPreset.params.shape,
	type = defaultPreset.params.type,
	// oxlint-disable-next-line typescript/no-deprecated -- upstream shader parameter kept for parity with the paper-design source
	pxSize,
	size = pxSize === undefined ? defaultPreset.params.size : pxSize,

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
}: DitheringProps) {
	const uniforms = {
		// Own uniforms
		u_colorBack: getShaderColorFromString(colorBack),
		u_colorFront: getShaderColorFromString(colorFront),
		u_shape: DitheringShapes[shape],
		u_type: DitheringTypes[type],
		u_pxSize: size,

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
	} satisfies DitheringUniforms
	return {
		fragmentShader: ditheringFragmentShader,
		uniforms,
		speed: speed,
		frame: frame,
		mipmaps: undefined,
	}
}
