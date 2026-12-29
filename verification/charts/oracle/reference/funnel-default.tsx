'use client'
// Reference side of `funnel-default`: the funnel of the docs demo (components/demos/funnel.tsx), plus a data update toggle.
import { FunnelChart } from '@showcase/migrated-charts'
import { useState } from 'react'

import { funnelData, funnelDataUpdated } from '../fixtures/funnel'

const ROWS = funnelData()
const UPDATED = funnelDataUpdated()

export default function FunnelDefault() {
	const [updated, setUpdated] = useState(false)
	return (
		<>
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
					<FunnelChart
						color="var(--chart-1)"
						data={updated ? UPDATED : ROWS}
						layers={3}
					/>
				</div>
			</div>
			<div className="oracle-controls">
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
}
