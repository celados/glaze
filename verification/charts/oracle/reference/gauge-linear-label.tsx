'use client'
// Reference side of the `gauge-linear-label` oracle case: the labelled gradient track of the docs demo (components/demos/gauge.tsx), through the migrated JSX API.
// The wrapper carries the oracle host attribute: a gauge has no `data-bkm-kit` of its own.
import { Gauge } from '@showcase/migrated-charts'
import { useState } from 'react'

import { gaugeDocs } from '../fixtures/polar'

export default function GaugeLinearLabel() {
	const [updated, setUpdated] = useState(false)
	return (
		<>
			<div className="oracle-box">
				<div
					data-bkm-kit=""
					style={{
						margin: '0 auto',
						maxWidth: 512,
						minWidth: 300,
						width: '100%',
					}}
				>
					<div
						style={{
							alignItems: 'center',
							display: 'flex',
							padding: '24px 0',
							width: '100%',
						}}
					>
						<Gauge
							centerValue={updated ? 513_000 : gaugeDocs.centerValue}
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
							value={updated ? 35 : 72}
						/>
					</div>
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
