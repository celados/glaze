'use client'
// Reference side of `funnel-vertical`: vertical funnel with straight edges, grid bands/lines and grouped labels.
import { FunnelChart } from '@showcase/migrated-charts'

import { funnelData } from '../fixtures/funnel'

const ROWS = funnelData()

export default function FunnelVertical() {
	return (
		<div className="oracle-box">
			<div
				style={{
					display: 'flex',
					justifyContent: 'center',
					width: '100%',
					WebkitFontSmoothing: 'antialiased',
					textRendering: 'optimizeLegibility',
				}}
			>
				<div style={{ width: 320 }}>
					<FunnelChart
						color="var(--chart-1)"
						data={ROWS}
						edges="straight"
						grid
						labelAlign="start"
						labelLayout="grouped"
						layers={3}
						orientation="vertical"
					/>
				</div>
			</div>
		</div>
	)
}
