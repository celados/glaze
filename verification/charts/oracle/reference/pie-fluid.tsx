'use client'
// Reference side of the `pie-fluid` oracle case: a pie with no `size`, filling a 360px column (the demo passes a size; fluid width is the default), through the migrated JSX API.
// The wrapper carries the oracle host attribute: a polar chart has no `data-bkm-kit` of its own. Its 3px left padding keeps the chart off the pixel grid (see pie-default).
import { PieChart, PieSlice } from '@showcase/migrated-charts'

import { pieData } from '../fixtures/polar'

const ROWS = pieData()

export default function PieFluid() {
	return (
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
				<div style={{ width: 360 }}>
					<PieChart data={ROWS} innerRadius={60}>
						{ROWS.map((item, i) => (
							<PieSlice index={i} key={item.label} />
						))}
					</PieChart>
				</div>
			</div>
		</div>
	)
}
