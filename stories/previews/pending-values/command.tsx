import type { PendingCase } from '../pending-case'

import {
	Command,
	CommandInput,
	CommandList,
} from '../../../src/components/command'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx): the highlighted command.
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'command',
		resolved: 'b',
		next: 'a',
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<Command
						items={[
							{ value: 'a', label: 'Alpha' },
							{ value: 'b', label: 'Beta' },
						]}
						value={value()}
					>
						<CommandInput aria-label="Pick command" />
						<CommandList />
					</Command>
				</div>
			)
		},
	}),
]
