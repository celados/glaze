import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import {
	Checkbox,
	CheckboxGroup,
	CheckboxItem,
} from '../../src/components/checkbox'
import {
	Field,
	FieldControl,
	FieldDescription,
	FieldGroup,
	FieldLabel,
} from '../../src/components/field'
import { FieldLegend, FieldSet } from '../../src/components/fieldset'
import { size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { DemoColumn } from '../previews/demo-column'
import { Readout } from './input-story'

// Field Set on UI SDK (docs/ui-sdk-migration/components/fieldset.md): each
// case is one of UI SDK's documented states with Glaze's look. The e2e is
// tests/storybook/fieldset.spec.ts and tests/conformance/fieldset.contract.ts.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 24 },
	grid: {
		display: 'grid',
		gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
		gap: size.gap,
	},
})

/** An address: the legend and the description name and describe the set. */
export function FieldsetDefault() {
	return (
		<DemoColumn width={360}>
			<FieldSet>
				<FieldLegend>Address</FieldLegend>
				<FieldDescription>
					We need your address to deliver your order.
				</FieldDescription>
				<FieldGroup>
					<Field name="street">
						<FieldLabel>Street address</FieldLabel>
						<FieldControl autocomplete="street-address" />
					</Field>
					<div {...stylex.props(s.grid)}>
						<Field name="city">
							<FieldLabel>City</FieldLabel>
							<FieldControl autocomplete="address-level2" />
						</Field>
						<Field name="postal-code">
							<FieldLabel>Postal code</FieldLabel>
							<FieldControl autocomplete="postal-code" />
						</Field>
					</div>
				</FieldGroup>
			</FieldSet>
		</DemoColumn>
	)
}

/**
 * `disabled`: every control inside is disabled and left out of the form; the
 * legend dims once. A checkbox outside the set toggles it.
 */
export function FieldsetDisabled() {
	const [same, setSame] = createSignal(true)
	const [submitted, setSubmitted] = createSignal('none')
	return (
		<DemoColumn width={360}>
			<form
				{...stylex.props(s.column)}
				onSubmit={(event) => {
					event.preventDefault()
					setSubmitted(
						[...new FormData(event.currentTarget)]
							.map(([name, value]) => `${name}=${String(value)}`)
							.join('&') || 'nothing',
					)
				}}
			>
				<Checkbox
					label="Billing same as shipping"
					checked={same()}
					onCheckedChange={(checked) => setSame(checked === true)}
				/>
				<FieldSet disabled={same()}>
					<FieldLegend>Billing address</FieldLegend>
					<FieldGroup>
						<Field name="billing-street">
							<FieldLabel>Street address</FieldLabel>
							<FieldControl defaultValue="1 Infinite Loop" />
						</Field>
						<Field name="billing-city">
							<FieldLabel>City</FieldLabel>
							<FieldControl defaultValue="Cupertino" />
						</Field>
					</FieldGroup>
				</FieldSet>
				<button type="submit" {...button({ variant: 'primary' })}>
					Save
				</button>
				<Readout name="submitted" label="Submitted">
					{submitted()}
				</Readout>
			</form>
		</DemoColumn>
	)
}

/**
 * A set inside a group, its legend in the field label's look; the legend names
 * the checkbox group inside.
 */
export function FieldsetNested() {
	return (
		<DemoColumn width={360}>
			<FieldSet>
				<FieldLegend>Profile</FieldLegend>
				<FieldGroup>
					<Field name="display-name">
						<FieldLabel>Display name</FieldLabel>
						<FieldControl defaultValue="Ada" />
					</Field>
					<FieldSet>
						<FieldLegend variant="label">Notifications</FieldLegend>
						<CheckboxGroup name="notify" defaultValue={['mentions']}>
							<CheckboxItem index={0} value="mentions" label="Mentions" />
							<CheckboxItem index={1} value="follows" label="New followers" />
						</CheckboxGroup>
					</FieldSet>
				</FieldGroup>
			</FieldSet>
		</DemoColumn>
	)
}
