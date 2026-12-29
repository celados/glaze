import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { Field, FieldDescription, FieldLabel } from '../../src/components/field'
import {
	IconBell,
	IconBookmark,
	IconCalendar,
} from '../../src/components/icons'
import {
	createListboxController,
	Listbox,
	ListboxItem,
	type ListData,
} from '../../src/components/listbox'
import { button } from '../../src/stylex/button'
import { DemoColumn } from '../previews/demo-column'
import { Readout } from './input-story'

// Review states of the UI SDK Listbox (docs/ui-sdk-migration/components/
// listbox.md); the e2e is tests/storybook/listbox.spec.ts and
// tests/conformance/listbox.contract.ts.

const styles = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 12 },
	stage: {
		display: 'flex',
		alignItems: 'flex-start',
		gap: 16,
		flexWrap: 'wrap',
	},
})

const secondary = () => button({ variant: 'secondary' })

export const topics = [
	{ value: 'comments', label: 'Comments' },
	{ value: 'mentions', label: 'Mentions' },
	{ value: 'reactions', label: 'Reactions' },
	{ value: 'sign-ins', label: 'New sign-ins', disabled: true },
	{ value: 'billing', label: 'Billing' },
]

const produce: ListData = [
	{ type: 'group', label: 'Fruits', items: ['Apple', 'Banana', 'Orange'] },
	{ type: 'separator' },
	{ type: 'group', label: 'Vegetables', items: ['Carrot', 'Broccoli'] },
]

/** One choice; the selection follows focus with `activation="automatic"`. */
export function ListboxSingle(props: { activation?: 'automatic' | 'manual' }) {
	const [value, setValue] = createSignal<string | null>('mentions')
	return (
		<DemoColumn>
			<div {...stylex.props(styles.column)}>
				<Listbox
					aria-label="Topic"
					items={topics}
					value={value()}
					onValueChange={(next) => setValue(next)}
					activation={props.activation}
				/>
				<Readout name="value" label="Value">
					{value() ?? 'null'}
				</Readout>
			</div>
		</DemoColumn>
	)
}

/** `multiple`: rows toggle; neighbouring chosen rows merge into one block. */
export function ListboxMultiple() {
	const [value, setValue] = createSignal<string[]>(['comments', 'mentions'])
	return (
		<DemoColumn>
			<div {...stylex.props(styles.column)}>
				<Listbox
					aria-label="Email me about"
					multiple
					items={topics}
					value={value()}
					onValueChange={(next) => setValue(next)}
				/>
				<Readout name="value" label="Value">
					{value().join(',')}
				</Readout>
			</div>
		</DemoColumn>
	)
}

/** Groups named by their headings, and a separator. */
export function ListboxGroups() {
	return (
		<DemoColumn>
			<Listbox
				aria-label="Produce"
				multiple
				items={produce}
				defaultValue={['Banana']}
			/>
		</DemoColumn>
	)
}

/** Composed rows with icons. */
export function ListboxIcons() {
	return (
		<DemoColumn>
			<Listbox aria-label="Notify" defaultValue="bell">
				<ListboxItem value="bell" label="Alerts" icon={IconBell} />
				<ListboxItem value="calendar" label="Events" icon={IconCalendar} />
				<ListboxItem value="bookmark" label="Saved" icon={IconBookmark} />
			</Listbox>
		</DemoColumn>
	)
}

/** A disabled list and a read-only one. */
export function ListboxLocked() {
	return (
		<div {...stylex.props(styles.stage)}>
			<DemoColumn width={200}>
				<Listbox
					aria-label="Disabled"
					disabled
					items={topics}
					defaultValue="billing"
				/>
			</DemoColumn>
			<DemoColumn width={200}>
				<Listbox
					aria-label="Read-only"
					readOnly
					items={topics}
					defaultValue="reactions"
				/>
			</DemoColumn>
		</div>
	)
}

/** A long list scrolls past `maxHeight`, starting at the chosen option. */
export function ListboxScrollable(props: { virtualFocus?: boolean }) {
	const zones = Array.from({ length: 27 }, (_, index) => {
		const offset = index - 12
		const sign = offset < 0 ? '−' : '+'
		return {
			value: `utc${offset}`,
			label: `UTC${sign}${String(Math.abs(offset)).padStart(2, '0')}:00`,
		}
	})
	return (
		<DemoColumn>
			<Listbox
				aria-label="Time zone"
				items={zones}
				defaultValue="utc9"
				maxHeight={200}
				virtualFocus={props.virtualFocus}
			/>
		</DemoColumn>
	)
}

/** `orientation="horizontal"`: Left and Right move. */
export function ListboxHorizontal() {
	return (
		<Listbox
			aria-label="Size"
			orientation="horizontal"
			items={['S', 'M', 'L', 'XL']}
			defaultValue="M"
		/>
	)
}

/** Inside a Field: its label names the list. */
export function ListboxInField() {
	return (
		<DemoColumn>
			<Field name="topic">
				<FieldLabel>Topic</FieldLabel>
				<Listbox items={topics} defaultValue="reactions" />
				<FieldDescription>What we email you about.</FieldDescription>
			</Field>
		</DemoColumn>
	)
}

/** `createListboxController()`: clears and selects everything from outside. */
export function ListboxControllerCase() {
	const listbox = createListboxController()
	const [value, setValue] = createSignal<string[]>([])
	return (
		<DemoColumn>
			<div {...stylex.props(styles.column)}>
				<Listbox
					aria-label="Topics"
					multiple
					items={topics}
					controller={listbox}
					onValueChange={(next) => setValue(next)}
				/>
				<div {...stylex.props(styles.stage)}>
					<button
						type="button"
						onClick={() => listbox.selectAll()}
						{...secondary()}
					>
						Select all
					</button>
					<button
						type="button"
						onClick={() => listbox.clear()}
						{...secondary()}
					>
						Clear
					</button>
				</div>
				<Readout name="value" label="Value">
					{value().join(',')}
				</Readout>
			</div>
		</DemoColumn>
	)
}

/** Native attributes and handlers reach the list. */
export function ListboxNative() {
	const [keys, setKeys] = createSignal('')
	return (
		<DemoColumn>
			<div {...stylex.props(styles.column)}>
				<Listbox
					id="native-list"
					data-probe="list"
					aria-label="Native"
					items={topics}
					onKeyDown={(event: KeyboardEvent) =>
						setKeys(`${keys()}${event.key};`)
					}
				/>
				<Readout name="keys">{keys()}</Readout>
			</div>
		</DemoColumn>
	)
}
