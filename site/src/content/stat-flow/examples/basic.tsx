import { StatFlow } from '@celados/glaze/stat-flow'
import { button } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import '@celados/glaze/chart.css'

export default function StatFlowBasic() {
	const [requests, setRequests] = createSignal(1250)
	return (
		<div {...stylex.attrs(s.stack)}>
			<StatFlow value={requests()} label="Requests" />
			<button
				type="button"
				{...button({ variant: 'secondary', size: 'compact' })}
				onClick={() => setRequests((n) => (n === 1250 ? 19847 : 1250))}
			>
				Update
			</button>
		</div>
	)
}

const s = stylex.create({
	stack: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-start',
		gap: 16,
	},
})
