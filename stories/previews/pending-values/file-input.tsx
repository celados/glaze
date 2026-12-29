import type { PendingCase } from '../pending-case'

import { FileInput } from '../../../src/components/file-input'
import { pendingCase } from '../pending-case'

const sample = (name: string) => new File(['x'], name, { type: 'text/plain' })

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'file-input',
		resolved: [sample('first.txt')],
		next: [sample('first.txt'), sample('second.txt')],
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<FileInput
						multiple
						listLabel="Pending files"
						triggerLabel="Browse pending files"
						value={value()}
					/>
				</div>
			)
		},
	}),
]
