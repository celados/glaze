import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { InputCopy } from '~/patterns/blocks/input-copy'

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 8, width: 288 },
	count: {
		margin: 0,
		paddingInline: 4,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		color: colors.mutedForeground,
	},
})

export default function CopyCallback() {
	const [copies, setCopies] = createSignal(0)
	return (
		<div {...stylex.props(s.stack)}>
			<InputCopy
				label="Share link"
				value="https://fluidfunctionalism.com/r/input-copy"
				onCopy={() => setCopies((count) => count + 1)}
			/>
			<p {...stylex.props(s.count)}>
				Copied {copies()} {copies() === 1 ? 'time' : 'times'}
			</p>
		</div>
	)
}
