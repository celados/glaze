import {
	Command,
	CommandEmpty,
	CommandInput,
	CommandList,
	createCommandController,
} from '@celados/glaze/command'
import { button } from '@celados/glaze/stylex/button'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 12, width: 420 },
	row: { display: 'flex', flexWrap: 'wrap', gap: 8 },
	readout: { margin: 0, fontSize: size.text, color: colors.mutedForeground },
})

const commands = [
	{ value: 'profile', label: 'Profile' },
	{ value: 'billing', label: 'Billing' },
	{ value: 'team', label: 'Team members' },
	{ value: 'logout', label: 'Log out' },
]

export default function CommandControlled() {
	const command = createCommandController()
	const [query, setQuery] = createSignal('')
	const [ran, setRan] = createSignal('nothing yet')
	return (
		<div {...stylex.attrs(s.column)}>
			<Command
				items={commands}
				controller={command}
				query={query()}
				onQueryChange={(next) => setQuery(next)}
				onAction={(value) => setRan(value)}
			>
				<CommandInput
					aria-label="Search settings"
					placeholder="Search settings…"
				/>
				<CommandEmpty>No results found.</CommandEmpty>
				<CommandList />
			</Command>
			<div {...stylex.attrs(s.row)}>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => setQuery('bil')}
				>
					Type “bil”
				</button>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => command.run()}
				>
					Run highlighted
				</button>
			</div>
			<p {...stylex.attrs(s.readout)}>Ran: {ran()}</p>
		</div>
	)
}
