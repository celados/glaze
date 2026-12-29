import { separatorStyle } from '@celados/glaze/stylex/separator'
import * as stylex from '@stylexjs/stylex'
import { Separator } from '@ui-sdk/solid/separator'

import { Separator as Styled } from '../../src/components/separator'

// "Composed from the layers": the hairline from `primitives/separator` and
// `stylex/separator` only, beside the pre-bound Separator;
// tests/storybook/separator.spec.ts checks both alike.

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 12, width: 320 },
})

export function SeparatorComposed() {
	const look = separatorStyle()
	return (
		<div {...stylex.attrs(s.stack)}>
			<span>Composed</span>
			<Separator data-testid="composed" {...look.root()} />
			<span>Pre-bound</span>
			<Styled data-testid="prebound" />
		</div>
	)
}
