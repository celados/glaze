// Glaze side of the `gauge-*` chart oracle cases (verification/charts/oracle/cases/gauge.ts): the same data and
// layers as the reference files, through Glaze's props. `bun run chart:oracle gauge` compares them.
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { GaugeChart } from '@celados/glaze/gauge-chart'
import { createSignal } from 'solid-js'

import { gaugeDocs } from '../../verification/charts/oracle/fixtures/polar'

import '../../verification/charts/oracle/frame.css'

const meta: Meta = {
	title: 'Oracle/GaugeChart',
	parameters: { layout: 'fullscreen' },
}

export default meta
type Story = StoryObj

function UpdateButton(props: { onClick: () => void }) {
	return (
		<div class="oracle-controls">
			<button id="oracle-update" type="button" onClick={props.onClick}>
				update
			</button>
		</div>
	)
}

export const Arc: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		return (
			<>
				<div class="oracle-box">
					<div
						data-gc-kit=""
						style={{
							margin: '0 auto',
							'max-width': '512px',
							'min-width': '300px',
							padding: '16px 0',
							width: '100%',
						}}
					>
						<GaugeChart
							centerValue={updated() ? 513_000 : gaugeDocs.centerValue}
							defaultLabel={gaugeDocs.defaultLabel}
							formatOptions={gaugeDocs.formatOptions}
							inactiveFillOpacity={gaugeDocs.inactiveFillOpacity}
							spacing={gaugeDocs.spacing}
							value={updated() ? 31 : gaugeDocs.value}
						/>
					</div>
				</div>
				<UpdateButton onClick={() => setUpdated((u) => !u)} />
			</>
		)
	},
}

export const Linear: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		return (
			<>
				<div class="oracle-box">
					<div
						data-gc-kit=""
						style={{
							margin: '0 auto',
							'max-width': '512px',
							'min-width': '300px',
							width: '100%',
						}}
					>
						<div
							style={{
								'align-items': 'center',
								display: 'flex',
								padding: '24px 0',
								width: '100%',
							}}
						>
							<GaugeChart
								inactiveFillOpacity={0.4}
								notchCornerRadius={3}
								notchLengthPercent={38}
								orientation="linear"
								spacing={0}
								totalNotches={72}
								useGradient
								value={updated() ? 35 : 72}
							/>
						</div>
					</div>
				</div>
				<UpdateButton onClick={() => setUpdated((u) => !u)} />
			</>
		)
	},
}

export const LinearLabel: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		return (
			<>
				<div class="oracle-box">
					<div
						data-gc-kit=""
						style={{
							margin: '0 auto',
							'max-width': '512px',
							'min-width': '300px',
							width: '100%',
						}}
					>
						<div
							style={{
								'align-items': 'center',
								display: 'flex',
								padding: '24px 0',
								width: '100%',
							}}
						>
							<GaugeChart
								centerValue={updated() ? 513_000 : gaugeDocs.centerValue}
								defaultLabel={gaugeDocs.defaultLabel}
								formatOptions={gaugeDocs.formatOptions}
								inactiveFillOpacity={0.4}
								labelAlign="center"
								labelPlacement="bottom"
								notchCornerRadius={3}
								orientation="linear"
								spacing={0}
								totalNotches={72}
								useGradient
								value={updated() ? 35 : 72}
							/>
						</div>
					</div>
				</div>
				<UpdateButton onClick={() => setUpdated((u) => !u)} />
			</>
		)
	},
}
