import * as stylex from '@stylexjs/stylex'

import { InputCopy } from '~/patterns/blocks/input-copy'

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 16, width: 288 },
})

export default function LeftAligned() {
	return (
		<div {...stylex.attrs(s.stack)}>
			<InputCopy
				align="left"
				value="npx shadcn@latest add https://www.fluidfunctionalism.com/r/input-copy.json"
			/>
			<InputCopy
				variant="button"
				align="left"
				value="npx shadcn@latest add https://www.fluidfunctionalism.com/r/input-copy.json"
			/>
		</div>
	)
}
