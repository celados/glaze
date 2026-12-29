import {
	Autocomplete,
	AutocompleteContent,
	AutocompleteInput,
} from '../../../../src/components/autocomplete'

export const claim = '[data-slot="autocomplete-input"]'

export function Fixture() {
	return (
		<Autocomplete items={['Lisbon', 'London', 'Lyon']} defaultValue="Lyon">
			<AutocompleteInput aria-label="Server city" />
			<AutocompleteContent />
		</Autocomplete>
	)
}
