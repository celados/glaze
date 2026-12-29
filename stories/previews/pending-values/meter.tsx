import type { PendingCase } from '../pending-case'

import {
	Meter,
	MeterIndicator,
	MeterLabel,
	MeterTrack,
	MeterValue,
} from '../../../src/components/meter'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'meter',
		resolved: 40,
		next: 80,
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<Meter value={value()}>
						<MeterLabel>Styled meter</MeterLabel>
						<MeterValue />
						<MeterTrack>
							<MeterIndicator />
						</MeterTrack>
					</Meter>
				</div>
			)
		},
	}),
]
