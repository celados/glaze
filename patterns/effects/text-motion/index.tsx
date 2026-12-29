import { motion } from '@celados/glaze/motion'
import { dynamic, isServer, type JSX, type ValidComponent } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { createEffect, createMemo, isStatic, untrack } from 'solid-js'

import type { Controller } from '../../shared/text-dom.motion'

import {
	attachTextReveal,
	attachTextScramble,
	attachTextCascade,
	attachChromaticReveal,
	type TextRevealOptions,
	type TextScrambleOptions,
	type ChromaticOptions,
} from '../../shared/text-animation.motion'
import { textMotionStyles as s } from '../../shared/text-motion'
import { attachLoader, type LoaderOptions } from '../loader/motion'
import {
	animatedNumberText,
	attachAnimatedNumber,
	attachNumberTicker,
	attachDigitSwap,
	digitSwapText,
	numberTickerText,
	type AnimatedNumberOptions,
	type NumberTickerOptions,
	type DigitSwapOptions,
} from './number.motion'

// Solid 2's compute/apply effect updates an owned DOM controller; the shared ref
// factory delays attachment until descendants exist and cancels stale refs.
export function textControllerRef<P>(
	read: () => P,
	attach: (root: HTMLElement, options: P) => Controller<P>,
) {
	let controller: Controller<P> | undefined
	const options = createMemo(read)
	createEffect(options, (options) => {
		controller?.update(options)
	})
	return motion<HTMLElement>((root) => {
		controller = attach(root, untrack(options))
		return () => {
			controller?.dispose()
			controller = undefined
		}
	})
}
function replacementRef<P>(
	read: () => P,
	attach: (root: HTMLElement, options: P) => () => void,
) {
	return textControllerRef(read, (root, options) => {
		let dispose = attach(root, options)
		return {
			update(next) {
				dispose()
				dispose = attach(root, next)
			},
			dispose() {
				dispose()
			},
		}
	})
}
type Presentation = { class?: string; 'data-testid'?: string }
export function TextReveal(
	props: TextRevealOptions &
		Presentation & { as?: ValidComponent; children?: JSX.Element },
) {
	const ref = replacementRef(
		() => ({
			text: props.text,
			split: props.split,
			stagger: props.stagger,
			delay: props.delay,
			blur: props.blur,
			yOffset: props.yOffset,
			spring: props.spring,
			once: props.once,
			whileInView: props.whileInView,
		}),
		attachTextReveal,
	)
	// A literal `as` renders on the compiled element path; only a reactive one pays for a memo.
	const Tag = dynamic(() => props.as ?? 'span', {
		static: isStatic(props, 'as'),
	})
	return (
		<Tag
			ref={ref}
			class={[stylex.props(s.block).class, props.class]}
			data-testid={props['data-testid']}
		>
			{props.children}
		</Tag>
	)
}
export function TextScramble(props: TextScrambleOptions & Presentation) {
	const ref = textControllerRef(
		() => ({
			text: props.text,
			duration: props.duration,
			glyphs: props.glyphs,
		}),
		attachTextScramble,
	)
	return (
		<span
			ref={ref}
			class={[stylex.props(s.group).class, props.class]}
			data-testid={props['data-testid']}
		/>
	)
}
export function TextCascade(props: { text: string } & Presentation) {
	const ref = textControllerRef(() => props.text, attachTextCascade)
	return (
		<span
			ref={ref}
			class={[stylex.props(s.cascade).class, props.class]}
			data-testid={props['data-testid']}
		/>
	)
}
export function TextShimmer(
	props: {
		children: JSX.Element
		duration?: number
		as?: ValidComponent
	} & Presentation,
) {
	const attrs = () => stylex.props(s.shimmer(props.duration ?? 2.5))
	const Tag = dynamic(() => props.as ?? 'span', {
		static: isStatic(props, 'as'),
	})
	return (
		<Tag
			{...attrs()}
			class={[attrs().class, props.class]}
			data-testid={props['data-testid']}
		>
			{props.children}
		</Tag>
	)
}
export function ChromaticTextReveal(props: ChromaticOptions & Presentation) {
	const ref = replacementRef(
		() => ({
			prefix: props.prefix,
			words: props.words,
			colors: props.colors,
			foregroundColor: props.foregroundColor,
			duration: props.duration,
			delay: props.delay,
			pauseDuration: props.pauseDuration,
			loop: props.loop,
			startOnView: props.startOnView,
			once: props.once,
			inViewMargin: props.inViewMargin,
		}),
		attachChromaticReveal,
	)
	return (
		<span
			ref={ref}
			class={[stylex.props(s.chromatic).class, props.class]}
			data-testid={props['data-testid']}
		/>
	)
}
export function AnimatedNumber(props: AnimatedNumberOptions & Presentation) {
	const ref = textControllerRef(
		() => ({
			value: props.value,
			duration: props.duration,
			format: props.format,
			startOnView: props.startOnView,
		}),
		attachAnimatedNumber,
	)
	return (
		<span
			ref={ref}
			class={[stylex.props(s.number).class, props.class]}
			data-testid={props['data-testid']}
		>
			{isServer ? animatedNumberText(props) : undefined}
		</span>
	)
}
export function NumberTicker(props: NumberTickerOptions & Presentation) {
	const ref = textControllerRef(
		() => ({
			value: props.value,
			digitClassName: props.digitClassName,
			digitStyles: props.digitStyles,
			pad: props.pad,
			duration: props.duration,
			stagger: props.stagger,
			startOnView: props.startOnView,
			prefix: props.prefix,
			suffix: props.suffix,
			blur: props.blur,
			locale: props.locale,
			format: props.format,
		}),
		attachNumberTicker,
	)
	return (
		<span
			ref={ref}
			class={[stylex.props(s.number).class, props.class]}
			data-testid={props['data-testid']}
		>
			{isServer ? numberTickerText(props) : undefined}
		</span>
	)
}
export function DigitSwap(props: DigitSwapOptions & Presentation) {
	const ref = textControllerRef(
		() => ({
			value: props.value,
			animationKey: props.animationKey,
			direction: props.direction,
			duration: props.duration,
			stagger: props.stagger,
			suffixLength: props.suffixLength,
			glyphClass: props.glyphClass,
			suffixClass: props.suffixClass,
			glyphStyles: props.glyphStyles,
			suffixStyles: props.suffixStyles,
		}),
		attachDigitSwap,
	)
	return (
		<span
			ref={ref}
			class={[stylex.props(s.row).class, props.class]}
			data-testid={props['data-testid']}
		>
			{isServer ? digitSwapText(props) : undefined}
		</span>
	)
}
export function Loader(props: LoaderOptions & Presentation) {
	const ref = textControllerRef(
		() => ({
			variant: props.variant,
			size: props.size,
			speed: props.speed,
			label: props.label,
		}),
		attachLoader,
	)
	return (
		<span ref={ref} class={props.class} data-testid={props['data-testid']} />
	)
}
