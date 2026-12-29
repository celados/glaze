import { createSignal } from 'solid-js'

import { Switch } from '../../../../src/components/switch'

export const claim = '[data-slot="switch"], [data-slot="switch-thumb"]'

export function Fixture() {
	const [hosted, setHosted] = createSignal(true)
	return (
		<>
			<section data-testid="switches">
				<Switch label="Uncontrolled" />
				<Switch
					label="Controlled"
					checked={hosted()}
					onCheckedChange={setHosted}
				/>
			</section>
			{/*
			 * A native form of switches: it submits before hydration (the server
			 * renders each switch's form input) and after it. `outside` joins the
			 * form through the `form` attribute.
			 */}
			<section data-testid="switch-form">
				<form id="switch-prefs" name="switch-prefs" action="/form-echo">
					<Switch label="Sync on" name="sync" defaultChecked />
					<Switch label="Sync off" name="paused" />
					<Switch label="Sync disabled" name="locked" defaultChecked disabled />
					<Switch
						label="Sync read-only"
						name="managed"
						value="managed"
						defaultChecked
						readOnly
					/>
					<button type="submit">Save preferences</button>
				</form>
				<Switch
					label="Sync outside"
					name="outside"
					value="yes"
					defaultChecked
					form="switch-prefs"
				/>
			</section>
		</>
	)
}
