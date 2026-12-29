import {
	resolveShader as resolveColorPanels,
	type ColorPanelsProps,
} from './shaders/color-panels'
import {
	resolveShader as resolveDithering,
	type DitheringProps,
} from './shaders/dithering'
import {
	resolveShader as resolveDotGrid,
	type DotGridProps,
} from './shaders/dot-grid'
import {
	resolveShader as resolveDotOrbit,
	type DotOrbitProps,
} from './shaders/dot-orbit'
import {
	resolveShader as resolveGodRays,
	type GodRaysProps,
} from './shaders/god-rays'
import {
	resolveShader as resolveGrainGradient,
	type GrainGradientProps,
} from './shaders/grain-gradient'
import {
	resolveShader as resolveMeshGradient,
	type MeshGradientProps,
} from './shaders/mesh-gradient'
import {
	resolveShader as resolveMetaballs,
	type MetaballsProps,
} from './shaders/metaballs'
import {
	resolveShader as resolveNeuroNoise,
	type NeuroNoiseProps,
} from './shaders/neuro-noise'
import {
	resolveShader as resolvePerlinNoise,
	type PerlinNoiseProps,
} from './shaders/perlin-noise'
import {
	resolveShader as resolvePulsingBorder,
	type PulsingBorderProps,
} from './shaders/pulsing-border'
import {
	resolveShader as resolveSimplexNoise,
	type SimplexNoiseProps,
} from './shaders/simplex-noise'
import {
	resolveShader as resolveSmokeRing,
	type SmokeRingProps,
} from './shaders/smoke-ring'
import {
	resolveShader as resolveSpiral,
	type SpiralProps,
} from './shaders/spiral'
import {
	resolveShader as resolveStaticMeshGradient,
	type StaticMeshGradientProps,
} from './shaders/static-mesh-gradient'
import {
	resolveShader as resolveStaticRadialGradient,
	type StaticRadialGradientProps,
} from './shaders/static-radial-gradient'
import { resolveShader as resolveSwirl, type SwirlProps } from './shaders/swirl'
import {
	resolveShader as resolveVoronoi,
	type VoronoiProps,
} from './shaders/voronoi'
import { resolveShader as resolveWarp, type WarpProps } from './shaders/warp'
import { resolveShader as resolveWater, type WaterProps } from './shaders/water'
import { resolveShader as resolveWaves, type WavesProps } from './shaders/waves'
export const SHADER_BACKGROUND_VARIANTS = [
	'mesh-gradient',
	'grain-gradient',
	'dot-grid',
	'dot-orbit',
	'warp',
	'waves',
	'water',
	'voronoi',
	'swirl',
	'smoke-ring',
	'static-radial-gradient',
	'neuro-noise',
	'metaballs',
	'god-rays',
	'spiral',
	'dithering',
	'pulsing-border',
	'color-panels',
	'static-mesh-gradient',
	'simplex-noise',
	'perlin-noise',
] as const
export type ShaderBackgroundVariant =
	(typeof SHADER_BACKGROUND_VARIANTS)[number]
export type ShaderBackgroundOptions =
	| ({ variant: 'mesh-gradient' } & MeshGradientProps)
	| ({ variant: 'grain-gradient' } & GrainGradientProps)
	| ({ variant: 'dot-grid' } & DotGridProps)
	| ({ variant: 'dot-orbit' } & DotOrbitProps)
	| ({ variant: 'warp' } & WarpProps)
	| ({ variant: 'waves' } & WavesProps)
	| ({ variant: 'water' } & WaterProps)
	| ({ variant: 'voronoi' } & VoronoiProps)
	| ({ variant: 'swirl' } & SwirlProps)
	| ({ variant: 'smoke-ring' } & SmokeRingProps)
	| ({ variant: 'static-radial-gradient' } & StaticRadialGradientProps)
	| ({ variant: 'neuro-noise' } & NeuroNoiseProps)
	| ({ variant: 'metaballs' } & MetaballsProps)
	| ({ variant: 'god-rays' } & GodRaysProps)
	| ({ variant: 'spiral' } & SpiralProps)
	| ({ variant: 'dithering' } & DitheringProps)
	| ({ variant: 'pulsing-border' } & PulsingBorderProps)
	| ({ variant: 'color-panels' } & ColorPanelsProps)
	| ({ variant: 'static-mesh-gradient' } & StaticMeshGradientProps)
	| ({ variant: 'simplex-noise' } & SimplexNoiseProps)
	| ({ variant: 'perlin-noise' } & PerlinNoiseProps)
export function resolveShaderBackground(options: ShaderBackgroundOptions) {
	switch (options.variant) {
		case 'mesh-gradient':
			return resolveMeshGradient(options)
		case 'grain-gradient':
			return resolveGrainGradient(options)
		case 'dot-grid':
			return resolveDotGrid(options)
		case 'dot-orbit':
			return resolveDotOrbit(options)
		case 'warp':
			return resolveWarp(options)
		case 'waves':
			return resolveWaves(options)
		case 'water':
			return resolveWater(options)
		case 'voronoi':
			return resolveVoronoi(options)
		case 'swirl':
			return resolveSwirl(options)
		case 'smoke-ring':
			return resolveSmokeRing(options)
		case 'static-radial-gradient':
			return resolveStaticRadialGradient(options)
		case 'neuro-noise':
			return resolveNeuroNoise(options)
		case 'metaballs':
			return resolveMetaballs(options)
		case 'god-rays':
			return resolveGodRays(options)
		case 'spiral':
			return resolveSpiral(options)
		case 'dithering':
			return resolveDithering(options)
		case 'pulsing-border':
			return resolvePulsingBorder(options)
		case 'color-panels':
			return resolveColorPanels(options)
		case 'static-mesh-gradient':
			return resolveStaticMeshGradient(options)
		case 'simplex-noise':
			return resolveSimplexNoise(options)
		case 'perlin-noise':
			return resolvePerlinNoise(options)
	}
}
