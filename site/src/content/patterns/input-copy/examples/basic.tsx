import * as stylex from '@stylexjs/stylex'

import { InputCopy } from '~/patterns/blocks/input-copy'

const s = stylex.create({ box: { width: 288 } })

export default function Basic() {
	return (
		<div {...stylex.attrs(s.box)}>
			<InputCopy value="npx shadcn@latest add https://www.fluidfunctionalism.com/r/input-copy.json" />
		</div>
	)
}
