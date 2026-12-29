import {
	Field,
	FieldControl,
	FieldLabel,
} from '../../../../src/components/field'
import {
	TriggerMenu,
	TriggerMenuContent,
	TriggerMenuInput,
	TriggerMenuStatus,
} from '../../../../src/components/trigger-menu'

export const claim = '[data-slot]'

const people = [
	{ value: 'hollis', label: 'Hollis fixture' },
	{ value: 'ines', label: 'Ines fixture' },
]

export function Fixture() {
	return (
		<TriggerMenu triggers={[{ char: '@', items: people }]}>
			<Field>
				<FieldLabel>Trigger fixture</FieldLabel>
				<FieldControl render={(control) => <TriggerMenuInput {...control} />} />
			</Field>
			<TriggerMenuStatus />
			<TriggerMenuContent />
		</TriggerMenu>
	)
}
