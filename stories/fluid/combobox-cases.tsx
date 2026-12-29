import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import {
	Combobox,
	ComboboxContent,
	ComboboxCreate,
	ComboboxInput,
	ComboboxItem,
	createComboboxController,
	type ListData,
} from '../../src/components/combobox'
import { Field, FieldDescription, FieldLabel } from '../../src/components/field'
import {
	IconCalendar,
	IconFlag,
	IconGlobe,
	IconSearch,
} from '../../src/components/icons'
import { button } from '../../src/stylex/button'
import { DemoColumn } from '../previews/demo-column'
import { Readout } from './input-story'

// Review states of the UI SDK Combobox (docs/ui-sdk-migration/components/
// combobox.md); the e2e is tests/storybook/combobox.spec.ts and
// tests/conformance/combobox.contract.ts.

const styles = stylex.create({
	stage: { display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' },
	column: { display: 'flex', flexDirection: 'column', gap: 12 },
	form: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-start',
		gap: 12,
	},
})

const secondary = () => button({ variant: 'secondary' })

export const frameworks = [
	{ value: 'next', label: 'Next.js' },
	{ value: 'sveltekit', label: 'SvelteKit' },
	{ value: 'nuxt', label: 'Nuxt' },
	{ value: 'remix', label: 'Remix' },
	{ value: 'astro', label: 'Astro' },
	{ value: 'solidstart', label: 'SolidStart' },
	{ value: 'qwik', label: 'Qwik City', disabled: true },
]

const countries = [
	'Argentina',
	'Australia',
	'Austria',
	'Belgium',
	'Brazil',
	'Canada',
	'Chile',
	'Denmark',
	'Finland',
	'France',
	'Germany',
	'Greece',
	'India',
	'Ireland',
	'Italy',
	'Japan',
	'Kenya',
	'Mexico',
	'Netherlands',
	'Norway',
	'Portugal',
	'Spain',
	'Sweden',
	'Switzerland',
]

const grouped: ListData = [
	{
		type: 'group',
		label: 'Meta-frameworks',
		items: [
			{ value: 'next', label: 'Next.js' },
			{ value: 'solidstart', label: 'SolidStart' },
		],
	},
	{ type: 'separator' },
	{
		type: 'group',
		label: 'Static',
		items: [
			{ value: 'astro', label: 'Astro' },
			{ value: 'eleventy', label: '11ty' },
		],
	},
]

/** A single choice from `items`, named by `aria-label`. */
export function ComboboxBasic(props: { defaultValue?: string | null }) {
	return (
		<DemoColumn>
			<Combobox items={frameworks} defaultValue={props.defaultValue ?? null}>
				<ComboboxInput
					aria-label="Framework"
					placeholder="Select a framework"
				/>
				<ComboboxContent />
			</Combobox>
		</DemoColumn>
	)
}

/** A search glyph in the box, a clear button, and rows with icons. */
export function ComboboxIcons() {
	const rows = [
		{ value: 'calendar', label: 'Calendar', icon: IconCalendar },
		{ value: 'flag', label: 'Flags', icon: IconFlag },
		{ value: 'globe', label: 'Regions', icon: IconGlobe },
	]
	return (
		<DemoColumn>
			<Combobox items={rows} defaultValue="flag">
				<ComboboxInput aria-label="View" icon={IconSearch} clearable />
				<ComboboxContent>
					<For each={rows}>
						{(row) => (
							<ComboboxItem
								value={row.value}
								label={row.label}
								icon={row.icon}
							/>
						)}
					</For>
				</ComboboxContent>
			</Combobox>
		</DemoColumn>
	)
}

/** Groups named by their labels, and a separator. */
export function ComboboxGroups() {
	return (
		<DemoColumn>
			<Combobox items={grouped}>
				<ComboboxInput aria-label="Framework" placeholder="Search…" />
				<ComboboxContent />
			</Combobox>
		</DemoColumn>
	)
}

/** A long list scrolls inside the popup, with the scroll fade. */
export function ComboboxLong() {
	return (
		<DemoColumn>
			<Combobox items={countries}>
				<ComboboxInput aria-label="Country" placeholder="Search countries" />
				<ComboboxContent />
			</Combobox>
		</DemoColumn>
	)
}

/** `multiple`: a chip per chosen value; the list stays open as rows toggle. */
export function ComboboxMultiple() {
	const [picked, setPicked] = createSignal<string[]>(['next', 'astro'])
	return (
		<div {...stylex.attrs(styles.column)}>
			<DemoColumn>
				<Combobox
					multiple
					items={frameworks}
					value={picked()}
					onValueChange={(next) => setPicked(next)}
				>
					<ComboboxInput aria-label="Frameworks" placeholder="Add…" clearable />
					<ComboboxContent />
				</Combobox>
			</DemoColumn>
			<Readout name="picked" label="Picked">
				{picked().join(',')}
			</Readout>
		</div>
	)
}

/**
 * `hideSelected`: a pick leaves the list, the chip is the way back; once every
 * item is a chip the list says so.
 */
export function ComboboxHideSelected(props: { defaultValue?: string[] }) {
	const [picked, setPicked] = createSignal<string[]>(
		props.defaultValue ?? ['next'],
	)
	return (
		<div {...stylex.attrs(styles.column)}>
			<DemoColumn>
				<Combobox
					multiple
					hideSelected
					items={frameworks.filter((f) => !f.disabled)}
					value={picked()}
					onValueChange={(next) => setPicked(next)}
				>
					<ComboboxInput
						aria-label="Frameworks"
						placeholder="Add frameworks…"
					/>
					<ComboboxContent
						emptyText="No framework found."
						allSelectedText="Every framework is added."
					/>
				</Combobox>
			</DemoColumn>
			<Readout name="picked" label="Picked">
				{picked().join(',')}
			</Readout>
		</div>
	)
}

/**
 * `hideSelected` uncontrolled, with recent suggestions: a chosen value leaves
 * the suggestions too, and a pick the app cancels (Remix is locked) stays a row.
 */
export function ComboboxHideSelectedGuarded() {
	const [note, setNote] = createSignal('')
	return (
		<div {...stylex.attrs(styles.column)}>
			<DemoColumn>
				<Combobox
					multiple
					hideSelected
					items={frameworks.filter((f) => !f.disabled)}
					emptyItems={[
						{
							type: 'group',
							label: 'Recent',
							items: [
								{ value: 'next', label: 'Next.js' },
								{ value: 'nuxt', label: 'Nuxt' },
							],
						},
					]}
					defaultValue={['next']}
					onValueChange={(next, details) => {
						if (next.includes('remix')) {
							details.cancel()
							setNote('Remix is locked.')
						} else setNote('')
					}}
				>
					<ComboboxInput
						aria-label="Frameworks"
						placeholder="Add frameworks…"
					/>
					<ComboboxContent emptyText="No framework found." />
				</Combobox>
			</DemoColumn>
			<Readout name="note" label="Note">
				{note()}
			</Readout>
		</div>
	)
}

/** `variant`: framed at rest, or invisible until hovered or focused. */
export function ComboboxVariants() {
	return (
		<div {...stylex.attrs(styles.column)}>
			<DemoColumn>
				<Combobox items={frameworks}>
					<ComboboxInput aria-label="Bordered" placeholder="Bordered" />
					<ComboboxContent />
				</Combobox>
				<Combobox items={frameworks}>
					<ComboboxInput
						aria-label="Borderless"
						placeholder="Borderless"
						variant="borderless"
					/>
					<ComboboxContent />
				</Combobox>
				<Combobox multiple items={frameworks} defaultValue={['next']}>
					<ComboboxInput
						aria-label="Borderless chips"
						placeholder="Add…"
						variant="borderless"
					/>
					<ComboboxContent />
				</Combobox>
			</DemoColumn>
		</div>
	)
}

/** Chips past the first line wrap under the clear button and the chevron. */
export function ComboboxManyChips() {
	return (
		<div {...stylex.attrs(styles.column)}>
			<DemoColumn>
				<Combobox
					multiple
					items={frameworks}
					defaultValue={['next', 'sveltekit', 'nuxt', 'remix', 'astro']}
				>
					<ComboboxInput aria-label="Frameworks" placeholder="Add…" clearable />
					<ComboboxContent />
				</Combobox>
			</DemoColumn>
		</div>
	)
}

/** `ComboboxCreate`: offers the query as a new label, then chooses it. */
export function ComboboxCreating() {
	const [labels, setLabels] = createSignal(['Bug', 'Feature', 'Design'])
	const [value, setValue] = createSignal<string[]>(['Bug'])
	return (
		<div {...stylex.attrs(styles.column)}>
			<DemoColumn>
				<Combobox<string, true>
					multiple
					value={value()}
					onValueChange={(next) => setValue(next)}
				>
					<ComboboxInput aria-label="Labels" placeholder="Add a label…" />
					<ComboboxContent>
						<For each={labels()}>
							{(label) => <ComboboxItem value={label} label={label} />}
						</For>
						<ComboboxCreate
							onCreate={(query) => {
								setLabels((list) => [...list, query])
								setValue((list) => [...list, query])
							}}
						/>
					</ComboboxContent>
				</Combobox>
			</DemoColumn>
			<Readout name="labels" label="Value">
				{value().join(',')}
			</Readout>
		</div>
	)
}

/**
 * Nothing to show: the empty line holds the popup's body. (A query only filters
 * once typed: UI SDK opens a list on every item, the spec types.)
 */
export function ComboboxEmpty() {
	return (
		<DemoColumn>
			<Combobox items={[] as typeof frameworks} defaultOpen>
				<ComboboxInput aria-label="Framework" />
				<ComboboxContent emptyText="No frameworks found." />
			</Combobox>
		</DemoColumn>
	)
}

/** `error`: the danger ring and the message describing the input. */
export function ComboboxError() {
	return (
		<DemoColumn>
			<Combobox items={frameworks}>
				<ComboboxInput aria-label="Framework" error="Choose a framework." />
				<ComboboxContent />
			</Combobox>
		</DemoColumn>
	)
}

/** `disabled` and `readOnly`: neither opens nor changes. */
export function ComboboxLocked() {
	return (
		<div {...stylex.attrs(styles.stage)}>
			<DemoColumn>
				<Combobox items={frameworks} defaultValue="next" disabled>
					<ComboboxInput aria-label="Disabled" />
					<ComboboxContent />
				</Combobox>
			</DemoColumn>
			<DemoColumn>
				<Combobox items={frameworks} defaultValue="astro" readOnly>
					<ComboboxInput aria-label="Read-only" />
					<ComboboxContent />
				</Combobox>
			</DemoColumn>
			<DemoColumn>
				<Combobox
					items={frameworks}
					multiple
					defaultValue={['next', 'remix']}
					readOnly
				>
					<ComboboxInput aria-label="Read-only chips" />
					<ComboboxContent />
				</Combobox>
			</DemoColumn>
		</div>
	)
}

/** `value`, `query` and `open`, each controlled; the last reasons are logged. */
export function ComboboxControlled() {
	const [value, setValue] = createSignal<string | null>('remix')
	const [open, setOpen] = createSignal(false)
	const [reason, setReason] = createSignal('none')
	return (
		<div {...stylex.attrs(styles.column)}>
			<div {...stylex.attrs(styles.stage)}>
				<DemoColumn>
					<Combobox
						items={frameworks}
						value={value()}
						onValueChange={(next, details) => {
							setValue(next)
							setReason(`value:${details.reason}`)
						}}
						open={open()}
						onOpenChange={(next, details) => {
							setOpen(next)
							setReason(`open:${details.reason}`)
						}}
					>
						<ComboboxInput aria-label="Framework" />
						<ComboboxContent />
					</Combobox>
				</DemoColumn>
				<button
					type="button"
					data-testid="set-astro"
					onClick={() => setValue('astro')}
					{...secondary()}
				>
					Choose Astro
				</button>
				<button
					type="button"
					data-testid="toggle-open"
					onClick={() => setOpen(!open())}
					{...secondary()}
				>
					Toggle
				</button>
			</div>
			<Readout name="state">
				{`${value() ?? 'null'} ${open() ? 'open' : 'closed'} ${reason()}`}
			</Readout>
		</div>
	)
}

/** `createComboboxController()` opens, sets and clears it from outside. */
export function ComboboxControllerCase() {
	const combobox = createComboboxController()
	const [value, setValue] = createSignal<string | null>(null)
	return (
		<div {...stylex.attrs(styles.column)}>
			<div {...stylex.attrs(styles.stage)}>
				<DemoColumn>
					<Combobox
						items={frameworks}
						controller={combobox}
						onValueChange={(next) => setValue(next)}
					>
						<ComboboxInput aria-label="Framework" />
						<ComboboxContent />
					</Combobox>
				</DemoColumn>
				<button type="button" onClick={() => combobox.open()} {...secondary()}>
					Open
				</button>
				<button
					type="button"
					onClick={() => combobox.setValue('nuxt')}
					{...secondary()}
				>
					Choose Nuxt
				</button>
				<button type="button" onClick={() => combobox.clear()} {...secondary()}>
					Clear
				</button>
			</div>
			<Readout name="value" label="Value">
				{value() ?? 'null'}
			</Readout>
		</div>
	)
}

/** Inside a Field: its label names the input, its description describes it. */
export function ComboboxInField(props: {
	invalid: boolean
	disabled: boolean
}) {
	return (
		<Field
			name="framework"
			invalid={props.invalid || undefined}
			disabled={props.disabled}
		>
			<FieldLabel>Framework</FieldLabel>
			<DemoColumn>
				<Combobox items={frameworks} defaultValue="astro">
					<ComboboxInput />
					<ComboboxContent />
				</Combobox>
			</DemoColumn>
			<FieldDescription>Used to scaffold the project.</FieldDescription>
		</Field>
	)
}

/** Native forms: `name` submits the value, not the text; reset restores it. */
export function ComboboxForm() {
	const [sent, setSent] = createSignal('')
	return (
		<form
			{...stylex.attrs(styles.form)}
			onSubmit={(event) => {
				event.preventDefault()
				setSent(
					new URLSearchParams(
						new FormData(event.currentTarget) as unknown as string[][],
					).toString(),
				)
			}}
		>
			<DemoColumn>
				<Combobox name="framework" items={frameworks} defaultValue="next">
					<ComboboxInput aria-label="Framework" />
					<ComboboxContent />
				</Combobox>
			</DemoColumn>
			<DemoColumn>
				<Combobox
					name="many"
					multiple
					items={frameworks}
					defaultValue={['remix', 'astro']}
				>
					<ComboboxInput aria-label="Many" />
					<ComboboxContent />
				</Combobox>
			</DemoColumn>
			<div {...stylex.attrs(styles.stage)}>
				<button type="submit" {...secondary()}>
					Submit
				</button>
				<button type="reset" {...secondary()}>
					Reset
				</button>
			</div>
			<Readout name="sent" label="Sent">
				{sent()}
			</Readout>
		</form>
	)
}

/** Native attributes and handlers on the input and the popup. */
export function ComboboxNative() {
	const [keys, setKeys] = createSignal('')
	return (
		<div {...stylex.attrs(styles.column)}>
			<DemoColumn>
				<Combobox items={frameworks}>
					<ComboboxInput
						id="native-input"
						data-probe="input"
						aria-label="Native"
						class="app-input"
						onKeyDown={(event) => setKeys(`${keys()}${event.key};`)}
					/>
					<ComboboxContent data-probe="content" class="app-content" />
				</Combobox>
			</DemoColumn>
			<Readout name="keys">{keys()}</Readout>
		</div>
	)
}
