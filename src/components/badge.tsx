import type { JSX } from '@solidjs/web'

import { omit, Show } from 'solid-js'

import type { BadgeOptions } from '../stylex/badge'

import { badge } from '../stylex/badge'

export type { BadgeVariant } from '../stylex/badge'
import type { StyleArg } from '../stylex/compose'

import { mergeStyle } from '../stylex/compose'

export type BadgeProps = Omit<JSX.HTMLAttributes<HTMLSpanElement>, 'color'> &
	BadgeOptions & {
		/** Compose overrides before serialization. */
		styles?: StyleArg
	}

/**
 * Fluid Functionalism Badge: a short label for status, category or metadata, a
 * shell over `badge()` (`badge-styles`). Color is one hex per hue; the solid
 * tint is mixed against the page background at render time, so one hex serves
 * light and dark.
 */
export function Badge(props: BadgeProps) {
	const rest = omit(
		props,
		'variant',
		'color',
		'highContrast',
		'size',
		'shape',
		'wrap',
		'styles',
		'class',
		'children',
	)
	const parts = () =>
		badge({
			variant: props.variant,
			color: props.color,
			highContrast: props.highContrast,
			size: props.size,
			shape: props.shape,
			wrap: props.wrap,
		})
	const root = () => parts().root(props.styles)
	return (
		<span
			{...rest}
			{...root()}
			class={[root().class, props.class]}
			style={mergeStyle(root().style, props.style)}
		>
			<Show when={props.variant === 'dot' || props.variant === 'ghost'}>
				<span {...parts().dot()} />
			</Show>
			<span {...parts().label()}>{props.children}</span>
		</span>
	)
}
