'use client'
// Reference side of the `ring-fluid` oracle case: rings with no `size`, filling a 360px column (the demo passes a size; fluid width is the default), through the migrated JSX API.
// The wrapper carries the oracle host attribute: a polar chart has no `data-bkm-kit` of its own. Its 3px left padding keeps the chart off the pixel grid (see pie-default).
import { Ring, RingCenter, RingChart } from '@showcase/migrated-charts'

import { ringData } from '../fixtures/polar'

const ROWS = ringData()

export default function RingFluid() {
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
					<RingChart data={ROWS}>
						{ROWS.map((item, i) => (
							<Ring index={i} key={item.label} />
						))}
						<RingCenter defaultLabel="Total Sessions" />
					</RingChart>
				</div>
			</div>
		</div>
	)
}
