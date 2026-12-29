// Parameter defaults and uniform mapping adapted from Paper Shaders 0.0.80 (Apache-2.0).
// https://github.com/paper-design/shaders/tree/main/packages/shaders-react/src/shaders/perlin-noise.tsx
import {
	defaultPatternSizing,
	getShaderColorFromString,
	perlinNoiseFragmentShader,
	ShaderFitOptions,
	type PerlinNoiseParams,
	type PerlinNoiseUniforms,
	type ShaderPreset,
} from '@paper-design/shaders'

export interface PerlinNoiseProps extends PerlinNoiseParams {
	maxPixelCount?: number
}

type PerlinNoisePreset = ShaderPreset<PerlinNoiseParams>

export const defaultPreset: PerlinNoisePreset = {
	name: 'Default',
	params: {
		...defaultPatternSizing,
		speed: 0.5,
		frame: 0,
		colorBack: '#632ad5',
		colorFront: '#fccff7',
		proportion: 0.35,
		softness: 0.1,
		octaveCount: 1,
		persistence: 1,
		lacunarity: 1.5,
	},
}

export function resolveShader({
	// Own props
	speed = defaultPreset.params.speed,
	frame = defaultPreset.params.frame,
	colorFront = defaultPreset.params.colorFront,
	colorBack = defaultPreset.params.colorBack,
	proportion = defaultPreset.params.proportion,
	softness = defaultPreset.params.softness,
	octaveCount = defaultPreset.params.octaveCount,
	persistence = defaultPreset.params.persistence,
	lacunarity,

	// Sizing props
	fit = defaultPreset.params.fit,
	worldWidth = defaultPreset.params.worldWidth,
	worldHeight = defaultPreset.params.worldHeight,
	scale = defaultPreset.params.scale,
	rotation = defaultPreset.params.rotation,
	originX = defaultPreset.params.originX,
	originY = defaultPreset.params.originY,
	offsetX = defaultPreset.params.offsetX,
	offsetY = defaultPreset.params.offsetY,
}: PerlinNoiseProps) {
	const uniforms = {
		// Own uniforms
		u_colorBack: getShaderColorFromString(colorBack),
		u_colorFront: getShaderColorFromString(colorFront),
		u_proportion: proportion,
		u_softness: softness ?? defaultPreset.params.softness,
		u_octaveCount: octaveCount ?? defaultPreset.params.octaveCount,
		u_persistence: persistence ?? defaultPreset.params.persistence,
		u_lacunarity: lacunarity ?? defaultPreset.params.lacunarity,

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
	} satisfies PerlinNoiseUniforms
	return {
		fragmentShader: perlinNoiseFragmentShader,
		uniforms,
		speed: speed,
		frame: frame,
		mipmaps: undefined,
	}
}
