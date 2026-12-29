import type { PendingCase } from '../pending-case'

import {
	Progress,
	ProgressIndicator,
	ProgressLabel,
	ProgressTrack,
	ProgressValue,
} from '../../../src/components/progress'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'progress',
		resolved: 40,
		next: 80,
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<Progress value={value()}>
						<ProgressLabel>Styled progress</ProgressLabel>
						<ProgressValue />
						<ProgressTrack>
							<ProgressIndicator />
						</ProgressTrack>
					</Progress>
				</div>
			)
		},
	}),
]
