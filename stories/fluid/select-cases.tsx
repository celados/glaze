import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import { Field, FieldDescription, FieldLabel } from '../../src/components/field'
import {
	Popover,
	PopoverContent,
	PopoverTitle,
	PopoverTrigger,
} from '../../src/components/popover'
import {
	createSelectController,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from '../../src/components/select'
import { colors, size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { Readout } from './input-story'

// Glaze-only review states of the UI SDK Select (docs/ui-sdk-migration/components/
// select.md). The FF docs sections are ./select-docs.tsx and the fixture
// states the `fluid-select` case (stories/previews/fluid-fixture.tsx); the e2e
// is tests/storybook/select.spec.ts and tests/conformance/select.contract.ts.

const styles = stylex.create({
	stage: { display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' },
	column: { display: 'flex', flexDirection: 'column', gap: 12 },
	cross: {
		display: 'grid',
		placeItems: 'center',
		paddingBlock: 220,
		paddingInline: 240,
	},
	form: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-start',
		gap: 12,
	},
	fieldset: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-start',
		gap: 8,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: 8,
		padding: 12,
	},
	label: { fontSize: size.caption, color: colors.mutedForeground },
})

const secondary = () => button({ variant: 'secondary' })

export const fruits = [
	{ value: 'apple', label: 'Apple' },
	{ value: 'banana', label: 'Banana' },
	{ value: 'cherry', label: 'Cherry' },
	{ value: 'mango', label: 'Mango' },
]

/** `multiple`: the value is an array, rows toggle and the list stays open. */
export function SelectMultiple() {
	const [picked, setPicked] = createSignal<string[]>(['apple'])
	return (
		<div {...stylex.attrs(styles.column)}>
			<Select
				multiple
				items={fruits}
				value={picked()}
				onValueChange={(next) => setPicked(next)}
				placeholder="Pick fruits"
			>
				<SelectTrigger aria-label="Fruits" />
				<SelectContent />
			</Select>
			<Readout name="picked" label="Picked">
				{picked().join(',')}
			</Readout>
		</div>
	)
}

const languages = [
	'Auto detect',
	'English',
	'French',
	'German',
	'Italian',
	'Japanese',
	'Korean',
	'Portuguese',
	'Spanish',
]

/**
 * `search` on the content (UI SDK's `SelectInput`, FF's searchable menu):
 * typing filters the rows, the arrow keys move through what is left, and an
 * empty line shows when nothing matches.
 */
export function SelectSearchable() {
	const [language, setLanguage] = createSignal<string | null>('Auto detect')
	return (
		<div {...stylex.attrs(styles.column)}>
			<Select
				items={languages}
				value={language()}
				onValueChange={(next) => setLanguage(next)}
				defaultOpen
			>
				<SelectTrigger aria-label="Language" />
				<SelectContent
					search
					searchLabel="Search languages"
					searchPlaceholder="Search languages"
					emptyText="No language found."
				/>
			</Select>
			<Readout name="picked" label="Picked">
				{language() ?? ''}
			</Readout>
		</div>
	)
}

/**
 * `search` with `emptyItems`: recent choices fill the list until something is
 * typed; a recent row picks like any other.
 */
export function SelectSearchableRecent() {
	const [language, setLanguage] = createSignal<string | null>(null)
	return (
		<div {...stylex.attrs(styles.column)}>
			<Select
				items={languages}
				emptyItems={[
					{ type: 'group', label: 'Recent', items: ['Japanese', 'Korean'] },
				]}
				value={language()}
				onValueChange={(next) => setLanguage(next)}
				placeholder="Language"
			>
				<SelectTrigger aria-label="Language" />
				<SelectContent search searchLabel="Search languages" />
			</Select>
			<Readout name="picked" label="Picked">
				{language() ?? ''}
			</Readout>
		</div>
	)
}

/** `search` with `multiple`: rows toggle, the search stays. */
export function SelectSearchableMultiple() {
	const [labels, setLabels] = createSignal<string[]>(['Bug', 'Feature'])
	return (
		<div {...stylex.attrs(styles.column)}>
			<Select
				multiple
				items={['Bug', 'Feature', 'Docs', 'Design', 'Performance', 'Security']}
				value={labels()}
				onValueChange={(next) => setLabels(next)}
				placeholder="Labels"
			>
				<SelectTrigger aria-label="Labels" />
				<SelectContent search searchPlaceholder="Search labels" />
			</Select>
			<Readout name="picked" label="Picked">
				{labels().join(',')}
			</Readout>
		</div>
	)
}

/**
 * `value` / `onValueChange(value, details)` and `open` / `onOpenChange(open,
 * details)`, each also set from outside; the last reasons are logged.
 */
export function SelectControlled() {
	const [value, setValue] = createSignal<string | null>('banana')
	const [open, setOpen] = createSignal(false)
	const [reason, setReason] = createSignal('none')
	return (
		<div {...stylex.attrs(styles.column)}>
			<div {...stylex.attrs(styles.stage)}>
				<Select
					items={fruits}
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
					<SelectTrigger aria-label="Fruit" />
					<SelectContent />
				</Select>
				<button
					type="button"
					data-testid="set-cherry"
					onClick={() => setValue('cherry')}
					{...secondary()}
				>
					Choose Cherry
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

/**
 * `controller={createSelectController()}`: opens, sets and clears the select
 * from buttons outside it. A controller's reads are not reactive; the readout
 * mirrors `onValueChange`.
 */
export function SelectControllerCase() {
	const select = createSelectController()
	const [value, setValue] = createSignal<string | null>(null)
	return (
		<div {...stylex.attrs(styles.column)}>
			<div {...stylex.attrs(styles.stage)}>
				<Select
					items={fruits}
					controller={select}
					onValueChange={(next) => setValue(next)}
					placeholder="Pick a fruit"
				>
					<SelectTrigger aria-label="Fruit" />
					<SelectContent />
				</Select>
				<button type="button" onClick={() => select.open()} {...secondary()}>
					Open
				</button>
				<button
					type="button"
					onClick={() => select.setValue('mango')}
					{...secondary()}
				>
					Choose Mango
				</button>
				<button type="button" onClick={() => select.clear()} {...secondary()}>
					Clear
				</button>
			</div>
			<Readout name="value" label="Value">
				{value() ?? 'null'}
			</Readout>
		</div>
	)
}

export type Presentation = 'popover' | 'sheet' | 'auto'

/**
 * `presentation`: a floating list, a bottom sheet, or a sheet on small touch
 * screens.
 */
export function SelectPresentation(props: { presentation: Presentation }) {
	return (
		<Select
			items={fruits}
			defaultValue="banana"
			presentation={props.presentation}
		>
			<SelectTrigger aria-label="Fruit" />
			<SelectContent />
		</Select>
	)
}

export type Side = 'top' | 'bottom'
export type Align = 'start' | 'center' | 'end'

/**
 * Placement on the content (`side`, `align`, Glaze's 6px `sideOffset`) and
 * `alignItemWithTrigger`, which lays the chosen row over the trigger like a
 * macOS select.
 */
export function SelectPlacement(props: {
	side: Side
	align: Align
	alignItemWithTrigger: boolean
}) {
	return (
		<div {...stylex.attrs(styles.cross)}>
			<Select
				items={[
					{ value: 'urgent', label: 'Urgent' },
					{ value: 'high', label: 'High' },
					{ value: 'medium', label: 'Medium' },
					{ value: 'low', label: 'Low' },
					{ value: 'none', label: 'No priority' },
				]}
				defaultValue="medium"
			>
				<SelectTrigger aria-label="Priority" />
				<SelectContent
					side={props.side}
					align={props.align}
					alignItemWithTrigger={props.alignItemWithTrigger}
				/>
			</Select>
		</div>
	)
}

/** A Select inside a Popover: Escape closes the list, then the popover. */
export function SelectInPopover() {
	const [value, setValue] = createSignal<string | null>(null)
	return (
		<div {...stylex.attrs(styles.stage)}>
			<Popover>
				<PopoverTrigger
					render={(trigger) => (
						<button type="button" {...trigger} {...secondary()}>
							Filters
						</button>
					)}
				/>
				<PopoverContent>
					<PopoverTitle>Filters</PopoverTitle>
					<Select
						items={fruits}
						value={value()}
						onValueChange={(next) => setValue(next)}
						placeholder="Pick a fruit"
					>
						<SelectTrigger aria-label="Fruit" />
						<SelectContent />
					</Select>
				</PopoverContent>
			</Popover>
			<Readout name="value" label="Value">
				{value() ?? 'null'}
			</Readout>
		</div>
	)
}

/** Right to left: the list aligns to the trigger's start (its right edge). */
export function SelectRtl() {
	return (
		<div dir="rtl" {...stylex.attrs(styles.stage)}>
			<Select
				items={[
					{ value: 'apple', label: 'تفاحة' },
					{ value: 'banana', label: 'موزة' },
					{ value: 'cherry', label: 'كرزة' },
				]}
				defaultValue="banana"
			>
				<SelectTrigger aria-label="فاكهة" />
				<SelectContent />
			</Select>
		</div>
	)
}

/**
 * Native forms: `name`, `required`, `defaultValue` and reset, `disabled`,
 * `readOnly`, `multiple` (one entry per value), an outside `<label for>`, a
 * disabling `<fieldset>`, and `form` joining a select outside the form.
 */
export function SelectForm() {
	const [submitted, setSubmitted] = createSignal('')
	const [fieldsetDisabled, setFieldsetDisabled] = createSignal(false)
	return (
		<div {...stylex.attrs(styles.column)}>
			<form
				id="select-form"
				{...stylex.attrs(styles.form)}
				onSubmit={(event) => {
					event.preventDefault()
					setSubmitted(
						[...new FormData(event.currentTarget)]
							.map(([name, value]) => `${name}=${String(value)}`)
							.join('&'),
					)
				}}
			>
				<label for="fruit-trigger" {...stylex.attrs(styles.label)}>
					Fruit
				</label>
				<Select name="fruit" required items={fruits} placeholder="Pick a fruit">
					<SelectTrigger id="fruit-trigger" />
					<SelectContent />
				</Select>
				<Select name="size" defaultValue="m" items={['s', 'm', 'l']}>
					<SelectTrigger aria-label="Size" />
					<SelectContent />
				</Select>
				<Select name="locked" disabled defaultValue="apple" items={fruits}>
					<SelectTrigger aria-label="Locked" />
					<SelectContent />
				</Select>
				<Select name="kept" readOnly defaultValue="cherry" items={fruits}>
					<SelectTrigger aria-label="Kept" />
					<SelectContent />
				</Select>
				<Select
					name="toppings"
					multiple
					defaultValue={['apple', 'mango']}
					items={fruits}
				>
					<SelectTrigger aria-label="Toppings" />
					<SelectContent />
				</Select>
				<fieldset
					disabled={fieldsetDisabled()}
					{...stylex.attrs(styles.fieldset)}
				>
					<Select name="inset" defaultValue="banana" items={fruits}>
						<SelectTrigger aria-label="In fieldset" />
						<SelectContent />
					</Select>
				</fieldset>
				<div {...stylex.attrs(styles.stage)}>
					<button type="submit" {...secondary()}>
						Submit
					</button>
					<button type="reset" {...secondary()}>
						Reset
					</button>
					<button
						type="button"
						data-testid="toggle-fieldset"
						onClick={() => setFieldsetDisabled(!fieldsetDisabled())}
						{...secondary()}
					>
						Toggle fieldset
					</button>
				</div>
			</form>
			<Select
				name="outside"
				form="select-form"
				defaultValue="mango"
				items={fruits}
			>
				<SelectTrigger aria-label="Outside" />
				<SelectContent />
			</Select>
			<Readout name="submitted" label="Submitted">
				{submitted()}
			</Readout>
		</div>
	)
}

/**
 * Inside a `Field`: the field's label names the trigger, its description
 * describes it, the field's `disabled` and `invalid` reach the select, and the
 * select keeps its own `readOnly` and `required`.
 */
export function SelectInField(props: {
	readOnly: boolean
	disabled: boolean
	invalid: boolean
}) {
	return (
		<Field
			name="visibility"
			disabled={props.disabled}
			invalid={props.invalid || undefined}
		>
			<FieldLabel>Visibility</FieldLabel>
			<Select
				readOnly={props.readOnly}
				required
				defaultValue="team"
				items={[
					{ value: 'team', label: 'Team' },
					{ value: 'private', label: 'Private' },
				]}
			>
				<SelectTrigger />
				<SelectContent />
			</Select>
			<FieldDescription>Who can see the project.</FieldDescription>
		</Field>
	)
}

type Member = { id: number; name: string }
const members: Member[] = [
	{ id: 1, name: 'Hollis Grant' },
	{ id: 2, name: 'Inès Moreau' },
	{ id: 3, name: 'Kofi Mensah' },
]

/** `Select<Member>`: object values with `itemToValue` and `itemToLabel`. */
export function SelectObjectValues() {
	const [member, setMember] = createSignal<Member | null>({ ...members[1]! })
	return (
		<div {...stylex.attrs(styles.column)}>
			<Select
				value={member()}
				onValueChange={(next) => setMember(next)}
				itemToValue={(m) => String(m.id)}
				itemToLabel={(m) => m.name}
				isItemEqualToValue={(a, b) => a.id === b.id}
				placeholder="Unassigned"
			>
				<SelectTrigger aria-label="Assignee" />
				<SelectContent>
					<For each={members}>
						{(m) => <SelectItem value={m} label={m.name} />}
					</For>
				</SelectContent>
			</Select>
			<Readout name="value" label="Value">
				{member()?.id ?? 'null'}
			</Readout>
		</div>
	)
}

/**
 * Native attributes and handlers reach the trigger and the list: `id`,
 * `data-*`, `aria-*`, `style`, `class`, and an `onKeyDown` that calls
 * `preventDefault()` on ArrowDown, which stops UI SDK's own.
 */
export function SelectNative() {
	const [keys, setKeys] = createSignal('')
	return (
		<div {...stylex.attrs(styles.column)}>
			<Select items={fruits} defaultValue="apple">
				<SelectTrigger
					id="native-trigger"
					data-probe="trigger"
					aria-label="Native"
					style={{ 'min-width': '220px' }}
					class="app-trigger"
					onKeyDown={(event) => {
						setKeys(`${keys()}${event.key};`)
						if (event.key === 'ArrowDown') event.preventDefault()
					}}
				/>
				<SelectContent data-probe="content" class="app-content" />
			</Select>
			<Readout name="keys">{keys()}</Readout>
		</div>
	)
}

/**
 * Composed rows only, no `items`: the trigger shows the value key until the
 * list mounts.
 */
export function SelectComposed() {
	return (
		<Select defaultValue="banana">
			<SelectTrigger aria-label="Fruit" />
			<SelectContent>
				<For each={fruits}>
					{(fruit) => <SelectItem value={fruit.value} label={fruit.label} />}
				</For>
			</SelectContent>
		</Select>
	)
}

/** Editorial underline triggers (`variant="underline"`): default, invalid and disabled. */
export function SelectUnderline() {
	return (
		<div {...stylex.attrs(styles.column)}>
			<Select defaultValue="apple" items={fruits}>
				<SelectTrigger aria-label="Fruit" variant="underline" />
				<SelectContent />
			</Select>
			<Select items={fruits} placeholder="Pick a fruit">
				<SelectTrigger
					aria-label="Required fruit"
					variant="underline"
					error="Choose a fruit."
				/>
				<SelectContent />
			</Select>
			<Select defaultValue="cherry" items={fruits} disabled>
				<SelectTrigger aria-label="Locked fruit" variant="underline" />
				<SelectContent />
			</Select>
		</div>
	)
}
