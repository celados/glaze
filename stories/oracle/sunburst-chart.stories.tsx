// Glaze side of the `sunburst-*` chart oracle cases (verification/charts/oracle/cases/sunburst.ts): the same data and
// layers as the reference files, through Glaze's data props. `bun run chart:oracle sunburst` compares them.
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { SunburstChart } from '@celados/glaze/sunburst-chart'
import { createSignal } from 'solid-js'

import {
	sunburstCompactData,
	sunburstData,
} from '../../verification/charts/oracle/fixtures/sunburst'

import '../../verification/charts/oracle/frame.css'

const DATA = sunburstData()
const COMPACT = sunburstCompactData()

const meta: Meta = {
	title: 'Oracle/SunburstChart',
	parameters: { layout: 'fullscreen' },
}

export default meta
type Story = StoryObj

export const Default: Story = {
	render: () => {
		const [focusId, setFocusId] = createSignal(DATA.name)
		return (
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
					<SunburstChart
						center
						data={DATA}
						focusId={focusId()}
						hint
						labels
						onFocusChange={setFocusId}
						size={440}
					/>
				</div>
			</div>
		)
	},
}

export const Compact: Story = {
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
				<SunburstChart center data={COMPACT} size={360} />
			</div>
		</div>
	),
}
