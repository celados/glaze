import { Field, FieldControl, FieldLabel } from '@celados/glaze/field'
import {
	TriggerMenu,
	TriggerMenuContent,
	TriggerMenuInput,
	TriggerMenuStatus,
	type TriggerDefinition,
} from '@celados/glaze/trigger-menu'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	frame: { width: 360 },
})

const people = [
	{ value: 'hollis', label: 'Hollis Grant' },
	{ value: 'kofi', label: 'Kofi Mensah' },
	{ value: 'wren', label: 'Wren Takahashi' },
]
const channels = [
	'announcements',
	'design',
	'engineering',
	'general',
	'support',
]

// A loader: the menu passes the query and aborts a stale request.
function searchChannels(query: string, { signal }: { signal: AbortSignal }) {
	return new Promise<string[]>((resolve, reject) => {
		const timer = setTimeout(
			() => resolve(channels.filter((c) => c.includes(query.toLowerCase()))),
			400,
		)
		signal.addEventListener('abort', () => {
			clearTimeout(timer)
			reject(signal.reason)
		})
	})
}

const triggers: TriggerDefinition[] = [
	{ char: '@', items: people },
	{
		char: '/',
		boundary: 'start',
		items: ['away', 'remind', 'search', 'status'],
	},
	{ char: '#', items: searchChannels },
]

export default function TriggerMenuTriggers() {
	return (
		<div {...stylex.props(s.frame)}>
			<TriggerMenu triggers={triggers}>
				<Field>
					<FieldLabel>Message</FieldLabel>
					<FieldControl
						render={(control) => (
							<TriggerMenuInput {...control} placeholder="Type @, / or #…" />
						)}
					/>
				</Field>
				<TriggerMenuStatus />
				<TriggerMenuContent />
			</TriggerMenu>
		</div>
	)
}
