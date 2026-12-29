import { createSignal, omit } from 'solid-js'

import {
	Checkbox,
	CheckboxGroup,
	CheckboxItem,
} from '../../../../src/components/checkbox'
import {
	Field,
	FieldDescription,
	FieldLabel,
} from '../../../../src/components/field'

const asSpan = (props: Record<string, unknown>) => <span {...props} />
const asTitle = (props: Record<string, unknown>) => {
	const rest = omit(props, 'for')
	return <span {...rest} />
}

export const claim =
	'[data-slot="checkbox"], [data-slot="checkbox-indicator"], [data-slot="checkbox-group"]'

export function Fixture() {
	const [hosted, setHosted] = createSignal<boolean | 'indeterminate'>(true)
	return (
		<>
			<section data-testid="checkboxes">
				<Checkbox label="Uncontrolled" />
				<Checkbox
					label="Controlled"
					checked={hosted()}
					onCheckedChange={setHosted}
				/>
				<Checkbox label="Partly" defaultChecked="indeterminate" />
				<Checkbox aria-label="Bare" defaultChecked />
				<CheckboxGroup
					aria-label="Letters"
					defaultValue={['a']}
					allValues={['a', 'b']}
				>
					<CheckboxItem index={0} parent label="Both letters" />
					<CheckboxItem index={1} value="a" label="Letter A" />
					<CheckboxItem index={2} value="b" label="Letter B" />
				</CheckboxGroup>
			</section>
			{/*
			 * A native form of checkboxes: it submits before hydration (the
			 * server renders each checkbox's form input) and after it. `outside`
			 * joins the form through the `form` attribute.
			 */}
			<section data-testid="checkbox-form">
				<form id="checkbox-prefs" name="checkbox-prefs" action="/form-echo">
					<Checkbox label="Box on" name="on" defaultChecked />
					<Checkbox label="Box off" name="off" />
					<Checkbox
						label="Box mixed"
						name="mixed"
						defaultChecked="indeterminate"
					/>
					<Checkbox
						label="Box disabled"
						name="locked"
						defaultChecked
						disabled
					/>
					<Checkbox
						label="Box read-only"
						name="managed"
						value="managed"
						defaultChecked
						readOnly
					/>
					<button type="submit">Save boxes</button>
				</form>
				<Checkbox
					label="Box outside"
					name="outside"
					value="yes"
					defaultChecked
					form="checkbox-prefs"
				/>
			</section>
			{/*
			 * A choice card: the card's `<label>` is the only label; the title
			 * (the field's own label, a `<span>`) names the checkbox and the
			 * description describes it, from the server HTML on.
			 */}
			<section data-testid="checkbox-card">
				<FieldLabel>
					<Field name="digest" orientation="horizontal" render={asSpan}>
						<Checkbox />
						<FieldLabel render={asTitle}>Email digest</FieldLabel>
						<FieldDescription render={asSpan}>
							A summary every Monday.
						</FieldDescription>
					</Field>
				</FieldLabel>
			</section>
		</>
	)
}
