import { createSignal, For } from 'solid-js'

import { CheckboxGroup, CheckboxItem } from '../../src/components/checkbox'
import {
	checkboxGroupDocsChecked,
	checkboxGroupDocsItems,
} from '../../verification/fluid/docs-data/checkbox-group'
import { DemoColumn } from '../previews/demo-column'

// The FF CheckboxGroup docs page (app/docs/checkbox-group/page.tsx) has one
// example section, "Basic" (reference case docs-checkbox-group).

/** "Basic". */
export function CheckboxGroupDocsExample() {
	const [checked, setChecked] = createSignal<string[]>(
		checkboxGroupDocsChecked.map((i) => checkboxGroupDocsItems[i]),
	)
	return (
		<DemoColumn>
			<CheckboxGroup
				aria-label="Fruits"
				value={checked()}
				onValueChange={setChecked}
			>
				<For each={checkboxGroupDocsItems}>
					{(label, i) => (
						<CheckboxItem index={i()} value={label} label={label} />
					)}
				</For>
			</CheckboxGroup>
		</DemoColumn>
	)
}
