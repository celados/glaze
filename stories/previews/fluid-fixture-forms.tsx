import type { JSX } from '@solidjs/web'

import { createSignal, For, Show } from 'solid-js'

import { Checkbox } from '../../src/components/checkbox'
import {
	checkboxRows,
	type FormsCase,
} from '../../verification/fluid/fixture-data-forms'

// Glaze-only cases of the reorganised form primitives:
// the standalone Checkbox (Field's own cases moved to
// stories/fluid/field-cases.tsx when it was rebuilt on UI SDK). Kept
// apart from fluid-fixture.tsx so parallel shards do not edit the same file.

function CheckboxCase(props: { bare: boolean }) {
	const [checked, setChecked] = createSignal(
		checkboxRows.map((row) => row.checked),
	)
	const toggle = (index: number) => (next: unknown) =>
		setChecked((all) =>
			all.map((value, i) => (i === index ? next === true : value)),
		)
	const allChecked = () => checked().every(Boolean)
	const someChecked = () => checked().some(Boolean)
	return (
		<div
			style={{
				display: 'flex',
				'flex-direction': props.bare ? 'row' : 'column',
				'align-items': props.bare ? 'center' : 'flex-start',
				gap: props.bare ? '16px' : '4px',
			}}
		>
			<Show when={props.bare}>
				<Checkbox
					aria-label="Select all"
					checked={
						allChecked() ? true : someChecked() ? 'indeterminate' : false
					}
					onCheckedChange={(next) =>
						setChecked((all) => all.map(() => next === true))
					}
				/>
			</Show>
			<For each={checkboxRows}>
				{(row, index) => (
					<Checkbox
						name={row.name}
						label={props.bare ? undefined : row.label}
						aria-label={props.bare ? row.label : undefined}
						checked={checked()[index()]}
						disabled={row.disabled}
						onCheckedChange={toggle(index())}
					/>
				)}
			</For>
			<Show when={!props.bare}>
				<Checkbox
					label="Select all"
					checked={
						allChecked() ? true : someChecked() ? 'indeterminate' : false
					}
					onCheckedChange={(next) =>
						setChecked((all) => all.map(() => next === true))
					}
				/>
			</Show>
		</div>
	)
}

export const fluidCasesForms: Record<
	FormsCase,
	(props: { mode: string }) => JSX.Element
> = {
	'fluid-checkbox': (props) => <CheckboxCase bare={props.mode === 'bare'} />,
}
