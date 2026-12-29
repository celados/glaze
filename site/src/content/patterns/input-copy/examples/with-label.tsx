import * as stylex from '@stylexjs/stylex'

import { InputCopy } from '~/patterns/blocks/input-copy'

const s = stylex.create({ box: { width: 288 } })

export default function WithLabel() {
	return (
		<div {...stylex.props(s.box)}>
			<InputCopy
				label="Install command"
				value="npx shadcn@latest add https://www.fluidfunctionalism.com/r/input-copy.json"
			/>
		</div>
	)
}
