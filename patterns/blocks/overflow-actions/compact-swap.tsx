import type { JSX } from '@solidjs/web'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import { createMemo } from 'solid-js'

import { compactSwapStyles as s } from './compact-swap-styles'
import { attachCompactSwap, type CompactSwapKind } from './compact-swap.motion'
export function CompactSwap(props: {
	value: string
	kind: CompactSwapKind
	children: JSX.Element
}) {
	const kind = createMemo(() => props.kind)
	const attach = motion<HTMLElement>((element) =>
		attachCompactSwap(element, kind()),
	)
	return (
		<span ref={attach} data-swap-key={props.value} {...stylex.attrs(s.root)}>
			<span data-compact-swap-current {...stylex.attrs(s.content)}>
				{props.children}
			</span>
		</span>
	)
}
