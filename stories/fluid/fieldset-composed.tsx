import { fieldsetStyle } from '@celados/glaze/stylex/fieldset'
import * as stylex from '@stylexjs/stylex'
import { FieldLegend, FieldSet } from '@ui-sdk/solid/field'

import {
	Field,
	FieldControl,
	FieldGroup,
	FieldLabel,
} from '../../src/components/field'
import {
	FieldLegend as GlazeLegend,
	FieldSet as GlazeFieldSet,
} from '../../src/components/fieldset'

// "Composed from the layers": a field set built the way an app builds its
// own, from the public layers only (docs/ui-sdk-migration/utilisation-layer.md):
// UI SDK's parts (`primitives/fieldset`) and the look (`stylex/fieldset`). The
// pre-bound one sits beside it; tests/storybook/fieldset.spec.ts checks that
// both behave alike.

const s = stylex.create({
	row: {
		display: 'grid',
		gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
		gap: 24,
	},
})

export function FieldsetComposed() {
	const f = fieldsetStyle()
	return (
		<div {...stylex.attrs(s.row)}>
			<FieldSet disabled {...f.root()}>
				<FieldLegend {...f.legend()}>Composed</FieldLegend>
				<FieldGroup>
					<Field>
						<FieldLabel>Composed email</FieldLabel>
						<FieldControl type="email" />
					</Field>
				</FieldGroup>
			</FieldSet>
			<GlazeFieldSet disabled>
				<GlazeLegend>Pre-bound</GlazeLegend>
				<FieldGroup>
					<Field>
						<FieldLabel>Pre-bound email</FieldLabel>
						<FieldControl type="email" />
					</Field>
				</FieldGroup>
			</GlazeFieldSet>
		</div>
	)
}
