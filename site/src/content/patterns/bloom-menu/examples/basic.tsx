import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { BloomMenu } from '~/patterns/blocks/bloom-menu'

const c = stylex.create({
	preview: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 16,
		minHeight: 340,
		width: '100%',
	},
	picked: { margin: 0, fontSize: 13, opacity: 0.7 },
})

export default function BloomMenuBasic() {
	const [picked, setPicked] = createSignal('nothing yet')
	return (
		<div {...stylex.attrs(c.preview)}>
			<BloomMenu onSelect={setPicked} />
			<p {...stylex.attrs(c.picked)}>Created: {picked()}</p>
		</div>
	)
}
