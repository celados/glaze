import type { JSX } from '@solidjs/web'

import { omit } from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { MarqueeStyleOptions } from '../stylex/marquee'

import { mergeStyle } from '../stylex/compose'
import { marquee } from '../stylex/marquee'

// Marquee: a shell over `stylex/marquee` (no UI SDK part; style-only, as
// Badge). The content scrolls past in a CSS loop; a copy, hidden from
// assistive technology and inert, closes the seam. It pauses under the
// pointer and while anything inside has focus, and holds still under reduced
// motion. Nothing is measured and no JavaScript runs.

type MarqueeOwn = MarqueeStyleOptions & {
	/** StyleX overrides for the root (the clip), composed after Glaze's. */
	styles?: StyleArg
	/** The items that scroll past, rendered twice (the copy is inert). */
	children?: JSX.Element
}

/**
 * The root `<div>`'s attributes and handlers (`id`, `aria-label`, `data-*`,
 * `class`, `style`, …), which land on the root, plus the look options. The root
 * is a `region`: name it with `aria-label`, or pass `role` to change it.
 */
export type MarqueeProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	keyof MarqueeOwn
> &
	MarqueeOwn

/**
 * Content that scrolls past in a loop (customer logos, a ticker): the root
 * clips it with faded edges, the track moves by one copy and starts over.
 */
export function Marquee(props: MarqueeProps) {
	const rest = omit(
		props,
		'vertical',
		'reverse',
		'paused',
		'pauseOnHover',
		'duration',
		'styles',
		'children',
		'class',
		'style',
	)
	const look = () =>
		marquee({
			vertical: props.vertical,
			reverse: props.reverse,
			paused: props.paused,
			pauseOnHover: props.pauseOnHover,
			duration: props.duration,
		})
	const root = () => look().root(props.styles)
	return (
		<div
			role="region"
			{...rest}
			class={[root().class, props.class]}
			style={mergeStyle(root().style, props.style)}
		>
			<div {...look().track()}>
				<div {...look().content()}>{props.children}</div>
				<div aria-hidden="true" inert {...look().content()}>
					{props.children}
				</div>
			</div>
		</div>
	)
}
