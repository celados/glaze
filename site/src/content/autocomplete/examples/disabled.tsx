import {
	Autocomplete,
	AutocompleteContent,
	AutocompleteInput,
} from '@celados/glaze/autocomplete'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: '100%', maxWidth: 320 } })

export default function AutocompleteDisabled() {
	return (
		<div {...stylex.props(s.column)}>
			<Autocomplete items={['Badge', 'Button']} defaultValue="Button" disabled>
				<AutocompleteInput
					placeholder="Find a component…"
					aria-label="Component"
				/>
				<AutocompleteContent />
			</Autocomplete>
		</div>
	)
}
