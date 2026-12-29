import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import {
	Autocomplete,
	AutocompleteContent,
	AutocompleteInput,
} from '../../src/components/autocomplete'
import { IconSearch } from '../../src/components/icons'
import { Switch } from '../../src/components/switch'
import { DemoColumn } from '../previews/demo-column'
import { Readout } from './input-story'

// Review states of the UI SDK Autocomplete (docs/ui-sdk-migration/components/
// autocomplete.md); the e2e is tests/storybook/autocomplete.spec.ts and
// tests/conformance/autocomplete.contract.ts.

const styles = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 12 },
})

export const fruits = [
	'Apple',
	'Apricot',
	'Avocado',
	'Banana',
	'Blackberry',
	'Blueberry',
	'Cherry',
	'Mango',
	'Orange',
	'Peach',
	'Pear',
]

/** Suggestions fill in the text; any text is valid. */
export function AutocompleteBasic(props: { inlineComplete?: boolean }) {
	const [text, setText] = createSignal('')
	return (
		<div {...stylex.props(styles.column)}>
			<DemoColumn>
				<Autocomplete
					items={fruits}
					inlineComplete={props.inlineComplete}
					onValueChange={(next) => setText(next)}
				>
					<AutocompleteInput aria-label="Fruit" placeholder="e.g. Mango" />
					<AutocompleteContent emptyText="No fruits found." />
				</Autocomplete>
			</DemoColumn>
			<Readout name="text">{text()}</Readout>
		</div>
	)
}

/** A search box: glass, clear, groups, and a submit on choose. */
export function AutocompleteSearch() {
	const [submitted, setSubmitted] = createSignal('')
	return (
		<div {...stylex.props(styles.column)}>
			<DemoColumn>
				<Autocomplete
					items={[
						{ type: 'group', label: 'Recent', items: ['Peach', 'Pear'] },
						{ type: 'separator' },
						{ type: 'group', label: 'All', items: fruits },
					]}
					submitOnSelect
					onSubmit={(value) => setSubmitted(value)}
				>
					<AutocompleteInput
						aria-label="Search"
						icon={IconSearch}
						clearable
						placeholder="Search fruits"
					/>
					<AutocompleteContent />
				</Autocomplete>
			</DemoColumn>
			<Readout name="submitted" label="Submitted">
				{submitted()}
			</Readout>
		</div>
	)
}

/** `value` controlled, with a trigger and an error. */
export function AutocompleteControlled() {
	const [value, setValue] = createSignal('Cherry')
	return (
		<div {...stylex.props(styles.column)}>
			<DemoColumn>
				<Autocomplete
					items={fruits}
					value={value()}
					onValueChange={(next) => setValue(next)}
				>
					<AutocompleteInput
						aria-label="Controlled fruit"
						triggerLabel="Show fruits"
						error={value() === '' ? 'Type a fruit.' : undefined}
					/>
					<AutocompleteContent />
				</Autocomplete>
			</DemoColumn>
			<Readout name="value" label="Value">
				{value()}
			</Readout>
		</div>
	)
}

/** `disabled`: neither focusable nor changed. */
export function AutocompleteDisabled() {
	return (
		<DemoColumn>
			<Autocomplete items={fruits} defaultValue="Mango" disabled>
				<AutocompleteInput aria-label="Disabled fruit" />
				<AutocompleteContent />
			</Autocomplete>
		</DemoColumn>
	)
}

/**
 * `status="loading"`: the input is busy and, after a beat, the loading glyph
 * takes the search glass's place (or a trailing slot without a glyph).
 */
export function AutocompleteLoading() {
	const [loading, setLoading] = createSignal(true)
	const status = () => (loading() ? 'loading' : 'idle')
	return (
		<div {...stylex.props(styles.column)}>
			<Switch
				label="Loading"
				checked={loading()}
				onCheckedChange={(next) => {
					setLoading(next)
				}}
			/>
			<DemoColumn>
				<div {...stylex.props(styles.column)}>
					<Autocomplete items={fruits} status={status()}>
						<AutocompleteInput
							aria-label="City"
							icon={IconSearch}
							placeholder="Search cities"
						/>
						<AutocompleteContent />
					</Autocomplete>
					<Autocomplete items={fruits} status={status()}>
						<AutocompleteInput aria-label="Country" placeholder="Country" />
						<AutocompleteContent />
					</Autocomplete>
				</div>
			</DemoColumn>
		</div>
	)
}
