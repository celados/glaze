import { Listbox } from '../../../../src/components/listbox'

export const claim = '[data-slot="listbox"], [data-slot="listbox-item"]'

export function Fixture() {
	return (
		<Listbox
			aria-label="Server topics"
			items={['Comments', 'Mentions', 'Billing']}
			defaultValue="Mentions"
		/>
	)
}
