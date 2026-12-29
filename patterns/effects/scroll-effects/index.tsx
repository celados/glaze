import type { JSX } from '@solidjs/web'
import type { MotionValue } from 'motion'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import {
	createMemo,
	createEffect,
	onCleanup,
	untrack,
	Show,
	type Element,
	omit,
} from 'solid-js'

import { isElement } from '../../shared/dom'
import { useSmoothScroll, type ScrollTarget } from '../smooth-scroll'
import {
	attachParallax,
	attachScrollProgress,
	attachScrollReveal,
	type ParallaxOptions,
	type ScrollRevealOptions,
} from './motion'
import { scrollEffectStyles as s } from './styles'
type Styled = { class?: string; styles?: stylex.StyleXStyles }
export interface ScrollRevealProps
	extends Omit<ScrollRevealOptions, 'root'>, Styled {
	children: Element
	root?: globalThis.Element | (() => globalThis.Element | null) | null
}
export function ScrollReveal(props: ScrollRevealProps) {
	let controller: ReturnType<typeof attachScrollReveal> | undefined
	const settings = createMemo(() => ({
		y: props.y,
		blur: props.blur,
		duration: props.duration,
		delay: props.delay,
		once: props.once,
		amount: props.amount,
		root:
			typeof props.root === 'function'
				? (props.root() as globalThis.Element | null)
				: isElement(props.root)
					? props.root
					: null,
	}))
	createEffect(settings, (value) => {
		controller?.update(value)
	})
	return (
		<div
			class={[stylex.props(props.styles).className, props.class]
				.filter(Boolean)
				.join(' ')}
			style={stylex.props(props.styles).style}
			ref={motion((element) => {
				controller = attachScrollReveal(element, settings())
				return () => {
					controller?.dispose()
					controller = undefined
				}
			})}
		>
			{props.children}
		</div>
	)
}
export interface ParallaxProps
	extends Omit<ParallaxOptions, 'container'>, Styled {
	children: Element
	container?: HTMLElement | (() => HTMLElement | null) | null
}
export function Parallax(props: ParallaxProps) {
	let controller: ReturnType<typeof attachParallax> | undefined
	const settings = createMemo(() => ({
		speed: props.speed,
		axis: props.axis,
		spring: props.spring,
		container:
			typeof props.container === 'function'
				? props.container()
				: props.container,
	}))
	createEffect(settings, (value) => {
		controller?.update(value)
	})
	return (
		<div
			data-parallax
			class={[stylex.props(props.styles).className, props.class]
				.filter(Boolean)
				.join(' ')}
			style={stylex.props(props.styles).style}
			ref={motion((element) => {
				controller = attachParallax(element, settings())
				return () => {
					controller?.dispose()
					controller = undefined
				}
			})}
		>
			{props.children}
		</div>
	)
}
type Common = Styled & { progress?: MotionValue<number>; spring?: boolean }
export type ScrollProgressProps = Common &
	(
		| {
				variant?: 'bar'
				position?: 'top' | 'bottom'
				height?: number
				fixed?: boolean
		  }
		| { variant: 'circle'; size?: number; thickness?: number }
	)
export function ScrollProgress(props: ScrollProgressProps) {
	return (
		<Show
			when={props.variant === 'circle'}
			fallback={<ProgressRenderer {...props} circle={false} />}
		>
			<ProgressRenderer {...props} circle={true} />
		</Show>
	)
}
function ProgressRenderer(props: ScrollProgressProps & { circle: boolean }) {
	const fallback = useSmoothScroll()
	let controller: ReturnType<typeof attachScrollProgress> | undefined,
		generation = 0
	const settings = createMemo(() => ({
		progress: props.progress ?? fallback.progress,
		spring: props.spring,
		variant: props.variant,
		size: props.variant === 'circle' ? props.size : undefined,
		thickness: props.variant === 'circle' ? props.thickness : undefined,
	}))
	createEffect(settings, (value) => {
		controller?.update(value)
	})
	onCleanup(() => {
		generation++
		controller?.dispose()
	})
	const ref = (element: HTMLElement | SVGElement | null) => {
		const revision = ++generation
		controller?.dispose()
		controller = undefined
		queueMicrotask(() => {
			if (revision === generation && element?.isConnected)
				controller = attachScrollProgress(element, untrack(settings))
		})
	}
	// A variant selects the component shape at mount; numeric dimensions remain live.
	const circle = untrack(() => props.circle)
	const Circle = () => {
		const size = () => (props.variant === 'circle' ? (props.size ?? 40) : 40),
			thickness = () =>
				props.variant === 'circle' ? (props.thickness ?? 3) : 3,
			radius = () => (size() - thickness()) / 2
		return (
			<svg
				aria-hidden="true"
				role="presentation"
				width={size()}
				height={size()}
				viewBox={`0 0 ${size()} ${size()}`}
				class={[stylex.props(s.circle, props.styles).className, props.class]
					.filter(Boolean)
					.join(' ')}
				style={stylex.props(s.circle, props.styles).style}
			>
				<circle
					cx={size() / 2}
					cy={size() / 2}
					r={radius()}
					fill="none"
					stroke-width={thickness()}
					{...stylex.attrs(s.track)}
				/>
				<circle
					ref={ref}
					cx={size() / 2}
					cy={size() / 2}
					r={radius()}
					fill="none"
					stroke-width={thickness()}
					stroke-linecap="round"
					stroke-dasharray={String(2 * Math.PI * radius())}
					transform={`rotate(-90 ${size() / 2} ${size() / 2})`}
					{...stylex.attrs(s.stroke)}
				/>
			</svg>
		)
	}
	const styles = () =>
		stylex.props(
			s.bar,
			props.variant !== 'circle' && props.fixed === false
				? s.absolute
				: s.fixed,
			props.variant !== 'circle' && props.position === 'bottom'
				? s.bottom
				: s.top,
			s.height(props.variant !== 'circle' ? (props.height ?? 2) : 2),
			props.styles,
		)
	return (
		<Show
			when={circle}
			fallback={
				<div
					aria-hidden="true"
					data-scroll-progress
					ref={ref}
					class={[styles().className, props.class].filter(Boolean).join(' ')}
					style={styles().style}
				/>
			}
		>
			<Circle />
		</Show>
	)
}
export interface ScrollToProps extends Omit<
	JSX.IntrinsicElements['button'],
	'onClick'
> {
	to: ScrollTarget
	offset?: number
	duration?: number
	styles?: stylex.StyleXStyles
	children: Element
}
export function ScrollTo(props: ScrollToProps) {
	const api = useSmoothScroll()
	const inlineStyle = () => {
		const generated = stylex.props(props.styles).style,
			supplied = props.style
		return typeof supplied === 'string'
			? `${Object.entries(generated ?? {})
					.map(([key, value]) => `${key}:${value}`)
					.join(';')};${supplied}`
			: {
					...generated,
					...(supplied && typeof supplied === 'object' ? supplied : {}),
				}
	}
	const rest = omit(
		props,
		'to',
		'offset',
		'duration',
		'styles',
		'style',
		'children',
		'class',
	)
	return (
		<button
			{...rest}
			type={props.type ?? 'button'}
			class={[stylex.props(props.styles).className, props.class]
				.filter(Boolean)
				.join(' ')}
			style={inlineStyle()}
			onClick={() =>
				api.scrollTo(props.to, {
					offset: props.offset,
					duration: props.duration,
				})
			}
		>
			{props.children}
		</button>
	)
}
