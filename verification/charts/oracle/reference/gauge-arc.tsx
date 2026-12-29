'use client'
// Reference side of the `gauge-arc` oracle case: the arc gauge of the docs demo (components/demos/gauge.tsx), through the migrated JSX API.
// The wrapper carries the oracle host attribute: a gauge has no `data-bkm-kit` of its own.
import { Gauge } from '@showcase/migrated-charts'
import { useState } from 'react'

import { gaugeDocs } from '../fixtures/polar'

export default function GaugeArc() {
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
						padding: '16px 0',
						width: '100%',
					}}
				>
					<Gauge
						centerValue={updated ? 513_000 : gaugeDocs.centerValue}
						defaultLabel={gaugeDocs.defaultLabel}
						formatOptions={gaugeDocs.formatOptions}
						inactiveFillOpacity={gaugeDocs.inactiveFillOpacity}
						spacing={gaugeDocs.spacing}
						value={updated ? 31 : gaugeDocs.value}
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
