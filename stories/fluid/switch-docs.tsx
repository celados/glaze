import { createSignal } from 'solid-js'

import { Switch } from '../../src/components/switch'
import {
	switchDocs,
	switchDocsDisabled,
} from '../../verification/fluid/docs-data/switch'

// The FF Switch docs page (app/docs/switch/page.tsx): "Basic" and "Disabled".
// The reference cases are the removed FF reference app's docs/switch.tsx.

/** "Basic". */
export function SwitchDocsExample() {
	const [checked, setChecked] = createSignal<boolean>(switchDocs.checked)
	return (
		<Switch
			label={switchDocs.label}
			checked={checked()}
			onCheckedChange={setChecked}
		/>
	)
}

/** "Disabled": `disabled`, never toggles. */
export function SwitchDisabledExample() {
	return (
		<Switch
			label={switchDocsDisabled.label}
			checked={switchDocsDisabled.checked}
			disabled
		/>
	)
}
