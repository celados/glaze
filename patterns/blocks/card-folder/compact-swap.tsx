import type { JSX } from '@solidjs/web'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'

import { attachCompactSwap, type CompactSwapKind } from './compact-swap-motion'
import { compactSwapStyles as s } from './compact-swap-styles'
export function CompactSwap(props: {
	value: string
	kind: CompactSwapKind
	children: JSX.Element
}) {
	const attach = motion<HTMLElement>((element) =>
		attachCompactSwap(element, props.kind),
	)
	return (
		<span ref={attach} data-swap-key={props.value} {...stylex.props(s.root)}>
			<span data-compact-swap-current {...stylex.props(s.content)}>
				{props.children}
			</span>
		</span>
	)
}
