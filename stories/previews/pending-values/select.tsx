import { For } from 'solid-js'

import type { PendingCase } from '../pending-case'

import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from '../../../src/components/select'
import { pendingCase } from '../pending-case'

const items = [
	{ value: 'a', label: 'Alpha' },
	{ value: 'b', label: 'Beta' },
]

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'select',
		resolved: 'b',
		next: 'a',
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<Select placeholder="Pick" items={items} value={value()}>
						<SelectTrigger aria-label="Pick" />
						<SelectContent>
							<For each={items}>
								{(item) => <SelectItem value={item.value} label={item.label} />}
							</For>
						</SelectContent>
					</Select>
				</div>
			)
		},
	}),
	pendingCase({
		name: 'select-open',
		resolved: true,
		editor: (p) => {
			const open = p.source()
			return (
				<div ref={p.mount}>
					<Select open={open()} items={items} defaultValue="a">
						<SelectTrigger aria-label="Select open" />
						<SelectContent />
					</Select>
				</div>
			)
		},
	}),
]
