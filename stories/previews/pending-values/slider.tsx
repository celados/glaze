import type { PendingCase } from '../pending-case'

import { Slider } from '../../../src/components/slider'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx), with the value shown.
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'slider',
		resolved: 40,
		next: 70,
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<Slider value={value()} label="Styled slider" />
				</div>
			)
		},
	}),
	pendingCase({
		name: 'slider-range',
		resolved: [20, 60],
		next: [30, 80],
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<Slider value={value()} label="Styled range" />
				</div>
			)
		},
	}),
]
