import type { PaperShaderElement } from '@paper-design/shaders'
import type { JSX } from '@solidjs/web'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import { createMemo, createEffect, untrack } from 'solid-js'

import {
	attachShaderBackground,
	type ShaderBackgroundParameters,
} from './motion'
import { shaderBackgroundStyles as s } from './styles'
export {
	SHADER_BACKGROUND_VARIANTS,
	type ShaderBackgroundVariant,
} from './utils'
export type ShaderBackgroundProps = ShaderBackgroundParameters &
	Omit<JSX.IntrinsicElements['div'], 'color' | 'ref' | 'onError'> & {
		class?: string
		styles?: stylex.StyleXStyles
		width?: string | number
		height?: string | number
		ref?: (element: PaperShaderElement | null) => void
	}
// Parameter keys mirror the 21 pure shader resolvers; remaining props belong to the DOM.
const parameterKeys = [
	'amplitude',
	'angle1',
	'angle2',
	'aspectRatio',
	'bandCount',
	'bloom',
	'blur',
	'brightness',
	'caustic',
	'center',
	'colorBack',
	'colorBloom',
	'colorFill',
	'colorFront',
	'colorGap',
	'colorGlow',
	'colorHighlight',
	'colorMid',
	'colorStroke',
	'colors',
	'contrast',
	'count',
	'density',
	'distortion',
	'distortionFreq',
	'distortionShift',
	'edges',
	'fadeIn',
	'fadeOut',
	'falloff',
	'fit',
	'focalAngle',
	'focalDistance',
	'frame',
	'frequency',
	'gap',
	'gapX',
	'gapY',
	'glow',
	'gradient',
	'grainMixer',
	'grainOverlay',
	'highlights',
	'image',
	'innerShape',
	'intensity',
	'layering',
	'length',
	'marginBottom',
	'marginLeft',
	'marginRight',
	'marginTop',
	'maxPixelCount',
	'midIntensity',
	'midSize',
	'minPixelRatio',
	'mixing',
	'noise',
	'noiseFrequency',
	'noiseIterations',
	'noiseScale',
	'octaveCount',
	'offsetX',
	'offsetY',
	'onError',
	'opacityRange',
	'originX',
	'originY',
	'persistence',
	'positions',
	'proportion',
	'pulse',
	'radius',
	'rotation',
	'roundness',
	'scale',
	'shape',
	'shapeScale',
	'size',
	'sizeRange',
	'smoke',
	'smokeSize',
	'softness',
	'spacing',
	'speed',
	'spotSize',
	'spots',
	'spotty',
	'spreading',
	'stepsPerColor',
	'strokeCap',
	'strokeTaper',
	'strokeWidth',
	'swirl',
	'swirlIterations',
	'thickness',
	'twist',
	'type',
	'variant',
	'waveX',
	'waveXShift',
	'waveY',
	'waveYShift',
	'waves',
	'webGlContextAttributes',
	'worldHeight',
	'worldWidth',
] as const
const dimension = (value: string | number | undefined) =>
	value === undefined
		? null
		: typeof value === 'number' ||
			  (value.trim() !== '' && Number.isFinite(Number(value)))
			? `${value}px`
			: value
export function ShaderBackground(props: ShaderBackgroundProps) {
	let controller: ReturnType<typeof attachShaderBackground> | undefined
	const settings = createMemo(
		() =>
			Object.fromEntries(
				parameterKeys.map((key) => [
					key,
					(props as unknown as Record<string, unknown>)[key],
				]),
			) as unknown as ShaderBackgroundParameters,
	)
	const excluded = new Set<string>([
		...parameterKeys,
		'class',
		'styles',
		'style',
		'width',
		'height',
		'ref',
		'children',
	])
	const nativeProps = () =>
		Object.fromEntries(
			Object.keys(props)
				.filter((key) => !excluded.has(key))
				.map((key) => [
					key,
					(props as unknown as Record<string, unknown>)[key],
				]),
		)
	const inlineStyle = () => {
		const generated = stylex.props(
			s.root,
			props.width !== undefined && s.width(dimension(props.width)!),
			props.height !== undefined && s.height(dimension(props.height)!),
			props.styles,
		).style
		const supplied = props.style
		return typeof supplied === 'string'
			? `${Object.entries(generated ?? {})
					.map(([key, value]) => `${key}:${value}`)
					.join(';')};${supplied}`
			: {
					...generated,
					...(supplied && typeof supplied === 'object' ? supplied : {}),
				}
	}
	createEffect(settings, (value) => {
		controller?.update(value)
	})
	const attach = motion((element: HTMLDivElement) => {
		controller = attachShaderBackground(element, settings())
		return () => {
			controller?.dispose()
			controller = undefined
		}
	})
	return (
		<div
			{...nativeProps()}
			data-shader-variant={props.variant}
			class={[
				stylex.props(
					s.root,
					props.width !== undefined && s.width(dimension(props.width)!),
					props.height !== undefined && s.height(dimension(props.height)!),
					props.styles,
				).className,
				props.class,
			]
				.filter(Boolean)
				.join(' ')}
			style={inlineStyle()}
			ref={[
				untrack(() => props.ref) as JSX.IntrinsicElements['div']['ref'],
				attach,
			]}
		>
			{props.children}
		</div>
	)
}
