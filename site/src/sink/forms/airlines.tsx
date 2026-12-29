import {
	Combobox,
	ComboboxContent,
	ComboboxInput,
} from '@celados/glaze/combobox'
import { Field, FieldLabel } from '@celados/glaze/field'
import { colors, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { ui } from './shared'

const airlines = [
	{ value: 'aer-lingus', label: 'Aer Lingus' },
	{ value: 'air-nz', label: 'Air New Zealand' },
	{ value: 'alaska', label: 'Alaska Airlines' },
	{ value: 'emirates', label: 'Emirates' },
	{ value: 'finnair', label: 'Finnair' },
	{ value: 'klm', label: 'KLM' },
	{ value: 'qantas', label: 'Qantas' },
	{ value: 'singapore', label: 'Singapore Airlines' },
	{ value: 'turkish', label: 'Turkish Airlines' },
]
const most = 4

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 10,
		width: '100%',
		maxWidth: 262,
	},
	count: {
		fontSize: typography.fontSize3,
		fontVariantNumeric: 'tabular-nums',
		color: colors.mutedForeground,
	},
	// The input takes the line under the chips, the chevron beside it.
	input: { flexBasis: 'calc(100% - 40px)' },
	note: {
		margin: 0,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
	},
})

/** A multiple combobox: each pick becomes a chip, up to four. */
export default function Airlines() {
	const [value, setValue] = createSignal<string[]>(['finnair', 'qantas'])
	return (
		<div {...stylex.props(s.root)}>
			<Field>
				<div {...stylex.props(ui.head)}>
					<FieldLabel>Preferred airlines</FieldLabel>
					<span {...stylex.props(s.count)}>
						{value().length} of {most}
					</span>
				</div>
				<Combobox
					multiple
					items={airlines}
					value={value()}
					onValueChange={setValue}
					maxSelected={most}
				>
					<ComboboxInput
						placeholder={value().length >= most ? '' : 'Add an airline'}
						styles={s.input}
					/>
					<ComboboxContent emptyText="No airline by that name." />
				</Combobox>
			</Field>
			<p {...stylex.props(s.note)}>Their fares show first in results.</p>
		</div>
	)
}
