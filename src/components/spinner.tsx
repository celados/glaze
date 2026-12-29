import type { JSX } from '@solidjs/web'

import { createMemo, omit } from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { SpinnerStyleOptions } from '../stylex/spinner'

import { mergeStyle } from '../stylex/compose'
import { spinnerStyle } from '../stylex/spinner'

type SpinnerOwn = {
	/**
	 * Glyph box in px, the glyph filling it. Omitted, the box follows the
	 * density theme's control height with the glyph at icon size centered in
	 * it, as the Button's loading state draws.
	 */
	size?: number
	/**
	 * Stroke width in the glyph's 16-unit box; FF's Button draws 1.5.
	 *
	 * @default 1.5
	 */
	strokeWidth?: number
	/** Pins the density step that sizes the box when `size` is omitted. */
	density?: SpinnerStyleOptions['density']
	/**
	 * Accessible name of the status. `false` makes the spinner decorative (the
	 * busy state is announced elsewhere, e.g. `aria-busy` on a button).
	 *
	 * @default 'Loading'
	 */
	label?: string | false
	class?: string
	styles?: StyleArg
}

/** Native attributes and handlers land on the status `<span>`. */
export type SpinnerProps = Omit<
	JSX.HTMLAttributes<HTMLSpanElement>,
	keyof SpinnerOwn | 'children' | 'ref'
> &
	SpinnerOwn

/**
 * Indeterminate loading indicator: the Fluid Functionalism Button's loading
 * glyph on its own. It inherits the text color.
 */
export function Spinner(props: SpinnerProps) {
	const native = omit(
		props,
		'size',
		'strokeWidth',
		'density',
		'label',
		'class',
		'styles',
	)
	const parts = createMemo(() =>
		spinnerStyle({ size: props.size, density: props.density }),
	)
	const root = () => parts().root(props.styles)
	return (
		<span
			{...native}
			role={props.label === false ? undefined : 'status'}
			aria-label={
				props.label === false ? undefined : (props.label ?? 'Loading')
			}
			aria-hidden={props.label === false ? 'true' : undefined}
			data-spinner
			{...root()}
			class={[root().class, props.class].filter(Boolean).join(' ')}
			style={mergeStyle(root().style, props.style)}
		>
			<svg
				viewBox="0 0 16 16"
				fill="none"
				aria-hidden="true"
				{...parts().glyph()}
			>
				<g {...parts().turn()}>
					<circle
						cx="8"
						cy="8"
						r="6.25"
						stroke="currentColor"
						stroke-width={props.strokeWidth ?? 1.5}
						stroke-linecap="round"
						pathLength="100"
						transform="rotate(-90 8 8)"
						{...parts().path()}
					/>
				</g>
			</svg>
		</span>
	)
}
