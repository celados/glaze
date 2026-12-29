import { createSignal } from 'solid-js'

import {
	Command,
	CommandEmpty,
	CommandFilters,
	CommandInput,
	CommandItem,
	CommandList,
	CommandTabs,
} from '../../../../src/components/command'
import {
	Select,
	SelectContent,
	SelectTrigger,
} from '../../../../src/components/select'

export const claim = '[data-slot="command"], [data-slot="command-item"]'

const tabs = [
	{ value: 'all', label: 'All' },
	{ value: 'files', label: 'Files' },
]

export function Fixture() {
	const [tab, setTab] = createSignal('all')
	return (
		<>
			{/*
			 * Composed rows: rows rendered from the list's state (`items` on the root,
			 * Glaze's default) log hydration key misses on UI SDK 0.1.0-beta.2
			 * (docs/ui-sdk-migration/components/command.md, Gaps).
			 */}
			<Command>
				<CommandInput aria-label="Server commands" />
				<CommandEmpty>No commands.</CommandEmpty>
				<CommandList>
					<CommandItem value="copy" label="Copy link" />
					<CommandItem value="duplicate" label="Duplicate" />
					<CommandItem value="archive" label="Archive" />
				</CommandList>
			</Command>
			{/* The header rows: a tab row, then a filter bar under it. */}
			<Command>
				<CommandInput aria-label="Server palette" />
				<CommandTabs tabs={tabs} value={tab()} onValueChange={setTab} />
				<CommandFilters>
					<Select items={['Any type', 'Files']} defaultValue="Any type">
						<SelectTrigger variant="borderless" aria-label="Type" />
						<SelectContent />
					</Select>
				</CommandFilters>
				<CommandList>
					<CommandItem value="open" label="Open file" />
				</CommandList>
			</Command>
		</>
	)
}
