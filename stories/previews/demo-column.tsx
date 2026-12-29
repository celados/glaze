import type { JSX } from '@solidjs/web'

import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	// FF's documentation demos mount these components in a 288px column
	// (`w-72 max-w-full`); Glaze components fill their container, so a story
	// that reproduces the demo owns that width here.
	column: (width: number) => ({ width, maxWidth: '100%' }),
})

/**
 * The demo column FF's docs give the component: 288px, never wider than its
 * parent.
 */
export function DemoColumn(props: { width?: number; children: JSX.Element }) {
	return (
		<div {...stylex.props(s.column(props.width ?? 288))}>{props.children}</div>
	)
}
