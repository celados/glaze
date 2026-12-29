import type { JSX } from '@solidjs/web'

import { createMemo, omit, Show } from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { ThinkingIndicatorStyleOptions } from '../stylex/thinking-indicator'

import {
	attachThinkingGlyph,
	attachThinkingWords,
	thinkingCircleA,
} from '../motion/fluid/thinking-indicator'
import { mergeStyle } from '../stylex/compose'
import { thinkingIndicatorStyle } from '../stylex/thinking-indicator'
import { motion } from './motion'

/** FF's words, cycled every 4 seconds. */
export const thinkingIndicatorWords = [
	'Thinking',
	'Moonwalking',
	'Planning',
	'Refining',
] as const

export type ThinkingIndicatorProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'class' | 'children'
> & {
	/**
	 * The label's words, rolled through in order. One word stays put.
	 *
	 * @default ['Thinking', 'Moonwalking', 'Planning', 'Refining']
	 */
	words?: readonly string[]
	/**
	 * Milliseconds between words.
	 *
	 * @default 4000
	 */
	interval?: number
	/**
	 * Show the morphing circle-infinity glyph before the label. `false` is a
	 * text-only indicator, e.g. inline before a streamed reply.
	 *
	 * @default true
	 */
	showIcon?: boolean
	/**
	 * What a screen reader hears, once: the cycling words are hidden from it so
	 * it does not re-announce every few seconds. Omitted, a single word is its
	 * own announcement, otherwise `Thinking…`.
	 */
	label?: string
	/** Pins the density step; omitted, the indicator follows the size theme. */
	size?: ThinkingIndicatorStyleOptions['size']
	class?: string
	/** StyleX overrides on the root, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * Fluid Functionalism ThinkingIndicator: a status line for work in progress, a
 * glyph that morphs between a circle and an infinity sign beside a label that
 * cycles through words under a light sweep. It fits any loading or progress
 * text, an agent's reply or a page that is still fetching.
 */
export function ThinkingIndicator(props: ThinkingIndicatorProps) {
	const rest = omit(
		props,
		'words',
		'interval',
		'showIcon',
		'label',
		'size',
		'styles',
		'class',
	)
	const words = createMemo(() => props.words ?? thinkingIndicatorWords)
	const longest = createMemo(() =>
		words().reduce((a, b) => (a.length >= b.length ? a : b), ''),
	)
	const parts = createMemo(() => thinkingIndicatorStyle({ size: props.size }))
	const root = () => parts().root(props.styles)
	// Read in the body: the attachment runs in an effect callback, with no
	// owner, where a compiled prop getter cannot create its memo.
	const word = createMemo(() => parts().word())
	// Restarts with the words or the interval.
	const stage = motion(
		(element: HTMLElement) =>
			attachThinkingWords(element, {
				words: words(),
				interval: props.interval,
				word: word(),
			}),
		() => [words(), props.interval],
	)
	// The attachment helper is typed for HTML elements; the glyph is SVG.
	const glyph = motion((element: HTMLElement) =>
		attachThinkingGlyph(element as unknown as SVGPathElement),
	)
	return (
		<div
			role="status"
			{...rest}
			{...root()}
			class={[root().class, props.class]}
			style={mergeStyle(root().style, props.style)}
		>
			{/* Static announcement; the cycling display below is aria-hidden. */}
			<span {...parts().srOnly()}>
				{props.label ?? (words().length === 1 ? words()[0] : 'Thinking…')}
			</span>
			<Show when={props.showIcon ?? true}>
				<svg
					aria-hidden="true"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="1.5"
					stroke-linecap="round"
					stroke-linejoin="round"
					{...parts().glyph()}
				>
					<path
						d={thinkingCircleA}
						ref={glyph as (element: SVGPathElement | null) => void}
					/>
				</svg>
			</Show>
			<span aria-hidden="true" data-thinking-words {...parts().words()}>
				{/* An invisible copy of the longest word reserves the width, so the
				    cycle never shifts what sits next to the indicator. */}
				<span {...parts().measure()}>{longest()}</span>
				<span ref={stage} {...parts().stage()} />
			</span>
		</div>
	)
}
