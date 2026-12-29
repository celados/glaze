import { Field, FieldControl, FieldLabel } from '@celados/glaze/field'
import { colors, size } from '@celados/glaze/tokens.stylex'
import {
	TriggerMenu,
	TriggerMenuContent,
	TriggerMenuHint,
	TriggerMenuInput,
	TriggerMenuStatus,
} from '@celados/glaze/trigger-menu'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 12, width: 360 },
	readout: { margin: 0, fontSize: size.text, color: colors.mutedForeground },
})

const commands = [
	{
		value: 'status',
		label: 'status',
		arguments: [
			{
				name: 'status',
				hint: '<status>',
				required: true,
				items: ['available', 'busy', 'away'],
			},
			{
				name: 'until',
				hint: '[until]',
				items: ['30m', '1h', '4h', 'today'],
				allowCustomValue: false,
			},
		],
	},
	{
		value: 'search',
		label: 'search',
		arguments: [{ name: 'query', hint: '<query>', required: true }],
	},
	{ value: 'clear', label: 'clear' },
]

export default function TriggerMenuCommands() {
	const [ran, setRan] = createSignal('nothing yet')
	return (
		<div {...stylex.attrs(s.column)}>
			<TriggerMenu
				triggers={[
					{ char: '/', boundary: 'start', type: 'command', items: commands },
				]}
				onSelect={(value, details) =>
					void setRan(
						[`/${value}`, ...Object.values(details.arguments)].join(' '),
					)
				}
			>
				<Field>
					<FieldLabel>Message</FieldLabel>
					<FieldControl
						render={(control) => (
							<TriggerMenuInput
								{...control}
								placeholder="Type / for commands…"
							/>
						)}
					/>
				</Field>
				<TriggerMenuHint />
				<TriggerMenuStatus />
				<TriggerMenuContent />
			</TriggerMenu>
			<p {...stylex.attrs(s.readout)}>Command: {ran()}</p>
		</div>
	)
}
