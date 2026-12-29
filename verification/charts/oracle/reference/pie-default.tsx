'use client'
// Reference side of the `pie-default` oracle case: the pie of the docs demo (components/demos/pie.tsx), through the migrated JSX API.
// The wrapper carries the oracle host attribute: a polar chart has no `data-bkm-kit` of its own. Its 3px left padding moves the chart 1.5px off the pixel grid: centred on it, one anti-aliased
// pixel of the pie's rim flickers between two captures of the reference itself (the oracle's settle compares captures byte for byte).
import { PieChart, PieSlice } from '@showcase/migrated-charts'
import { useState } from 'react'

import { pieData, pieDataUpdated } from '../fixtures/polar'

const ROWS = pieData()
const UPDATED = pieDataUpdated()

export default function PieDefault() {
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
					<PieChart data={data} size={280}>
						{data.map((item, i) => (
							<PieSlice index={i} key={item.label} />
						))}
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
