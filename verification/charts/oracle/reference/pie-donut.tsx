'use client'
// Reference side of the `pie-donut` oracle case: a donut with a center, rounded and padded slices and each hover effect (translate, grow, none, a custom offset), through the migrated JSX API.
// The wrapper carries the oracle host attribute: a polar chart has no `data-bkm-kit` of its own. Its 3px left padding keeps the chart off the pixel grid (see pie-default).
import { PieCenter, PieChart, PieSlice } from '@showcase/migrated-charts'
import { useState } from 'react'

import { pieData, pieDataUpdated } from '../fixtures/polar'

const ROWS = pieData()
const UPDATED = pieDataUpdated()
const CURRENCY = {
	style: 'currency' as const,
	currency: 'USD',
	maximumFractionDigits: 0,
}

export default function PieDonut() {
	const [updated, setUpdated] = useState(false)
	const data = updated ? UPDATED : ROWS
	return (
		<>
			<div className="oracle-box">
				<div
					data-bkm-kit=""
					style={{
						display: 'flex',
						justifyContent: 'center',
						width: '100%',
						paddingLeft: 3,
						boxSizing: 'border-box',
					}}
				>
					<PieChart
						cornerRadius={4}
						data={data}
						innerRadius={80}
						padAngle={0.02}
						size={280}
					>
						<PieSlice index={0} />
						<PieSlice hoverEffect="grow" index={1} />
						<PieSlice hoverEffect="none" index={2} />
						<PieSlice hoverOffset={16} index={3} />
						<PieSlice index={4} />
						<PieCenter defaultLabel="Total sales" formatOptions={CURRENCY} />
					</PieChart>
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
