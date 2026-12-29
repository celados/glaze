import type { JSX } from '@solidjs/web'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import { createMemo, createSignal, omit } from 'solid-js'

import { buttonStyles as m } from '../../shared/beui-button'
import { attachButtonMotion } from '../../shared/button.motion'
import { attachMetallicButton } from './motion'

const beuiSizes = { sm: m.sm, md: m.md, lg: m.lg, icon: m.icon } as const

/** Sizes of the beUI metallic recipe (it keeps its own geometry). */
export type BeuiButtonSize = 'sm' | 'md' | 'lg' | 'icon'

/**
 * BeUI metallic button (extension layer). Keeps its own beUI recipe until the
 * extension layer is remapped.
 */
export type MetallicButtonProps =
	JSX.ButtonHTMLAttributes<HTMLButtonElement> & {
		size?: BeuiButtonSize
		pressScale?: number
		hoverScale?: number
		paused?: boolean
		styles?: stylex.StyleXStyles
	}

export function MetallicButton(props: MetallicButtonProps) {
	const rest = omit(
		props,
		'paused',
		'children',
		'class',
		'size',
		'pressScale',
		'hoverScale',
		'styles',
	)
	const [hovered, setHovered] = createSignal(false)
	const pressScale = createMemo(() => props.pressScale ?? 0.93)
	const hoverScale = createMemo(() => props.hoverScale ?? 1.02)
	const paused = createMemo(() => props.paused ?? false)
	const press = motion((element) =>
		attachButtonMotion(element, {
			pressScale,
			hoverScale,
			ripple: () => false,
		}),
	)
	const metallic = motion((element) =>
		attachMetallicButton(element, {
			paused,
		}),
	)
	const attrs = () =>
		stylex.attrs(
			m.root,
			m.ghost,
			m.metallicRoot,
			beuiSizes[props.size ?? 'md'],
			props.size === 'icon' && m.metallicIconSize,
			props.styles,
		)
	return (
		<button
			type="button"
			{...rest}
			onPointerEnter={() => setHovered(true)}
			onPointerLeave={() => setHovered(false)}
			ref={(element) => {
				press(element)
				metallic(element)
			}}
			{...attrs()}
			class={[attrs().class, props.class]}
		>
			<span
				aria-hidden="true"
				data-metallic-silver
				{...stylex.attrs(m.metallicSilver)}
			/>
			<span
				aria-hidden="true"
				data-metallic-shimmer
				{...stylex.attrs(m.metallicShimmer)}
			/>
			<span
				aria-hidden="true"
				{...stylex.attrs(m.metallicInner, hovered() && m.metallicInnerHover)}
			/>
			<span aria-hidden="true" {...stylex.attrs(m.metallicEdge)} />
			<span {...stylex.attrs(m.metallicContent)}>{props.children}</span>
		</button>
	)
}
