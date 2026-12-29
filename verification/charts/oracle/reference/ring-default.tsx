'use client'
// Reference side of the `ring-default` oracle case: the rings of the docs demo (components/demos/ring.tsx), through the migrated JSX API.
// The wrapper carries the oracle host attribute: a polar chart has no `data-bkm-kit` of its own. Its 3px left padding moves the chart 1.5px off the pixel grid: centred on it, one anti-aliased
// pixel of the ring's rim flickers between two captures of the reference itself (the oracle's settle compares captures byte for byte).
import { Ring, RingCenter, RingChart } from '@showcase/migrated-charts'
import { useState } from 'react'

import { ringData, ringDataUpdated } from '../fixtures/polar'

const ROWS = ringData()
const UPDATED = ringDataUpdated()

export default function RingDefault() {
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
					<RingChart data={data} size={320}>
						{data.map((item, i) => (
							<Ring index={i} key={item.label} />
						))}
						<RingCenter defaultLabel="Total Sessions" />
					</RingChart>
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
