// Glaze side of the `ring-*` chart oracle cases (verification/charts/oracle/cases/ring.ts): the same data and
// layers as the reference files, through Glaze's data props. `bun run chart:oracle ring` compares them.
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { RingChart } from '@celados/glaze/ring-chart'
import { createSignal } from 'solid-js'

import {
	ringData,
	ringDataUpdated,
} from '../../verification/charts/oracle/fixtures/polar'

import '../../verification/charts/oracle/frame.css'

const ROWS = ringData()
const UPDATED = ringDataUpdated()

const meta: Meta = {
	title: 'Oracle/RingChart',
	parameters: { layout: 'fullscreen' },
}

export default meta
type Story = StoryObj

export const Default: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		return (
			<>
				<div class="oracle-box">
					<div
						data-gc-kit=""
						style={{
							display: 'flex',
							'justify-content': 'center',
							width: '100%',
							'padding-left': '3px',
							'box-sizing': 'border-box',
						}}
					>
						<RingChart
							data={updated() ? UPDATED : ROWS}
							size={320}
							center={{ defaultLabel: 'Total Sessions' }}
						/>
					</div>
				</div>
				<div class="oracle-controls">
					<button
						id="oracle-update"
						type="button"
						onClick={() => setUpdated((u) => !u)}
					>
						update
					</button>
				</div>
			</>
		)
	},
}

export const Fluid: Story = {
	render: () => (
		<div class="oracle-box">
			<div
				data-gc-kit=""
				style={{
					display: 'flex',
					'justify-content': 'center',
					width: '100%',
					'padding-left': '3px',
					'box-sizing': 'border-box',
				}}
			>
				<div style={{ width: '360px' }}>
					<RingChart data={ROWS} center={{ defaultLabel: 'Total Sessions' }} />
				</div>
			</div>
		</div>
	),
}
