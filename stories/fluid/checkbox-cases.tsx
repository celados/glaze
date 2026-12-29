import * as stylex from '@stylexjs/stylex'
import { createSignal, For, omit } from 'solid-js'

import {
	Checkbox,
	CheckboxGroup,
	CheckboxItem,
	createCheckboxController,
	createCheckboxGroupController,
	type CheckedState,
} from '../../src/components/checkbox'
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from '../../src/components/field'
import { size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { DemoColumn } from '../previews/demo-column'
import { Readout } from './input-story'

// Glaze-only states of Checkbox on UI SDK (docs/ui-sdk-migration/components/checkbox.md):
// each is one of UI SDK's documented Checkbox behaviors with Glaze's look. The
// e2e is tests/storybook/checkbox.spec.ts and tests/conformance/checkbox.contract.ts.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
	row: { display: 'flex', alignItems: 'center', gap: size.gap },
	stack: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-start',
		gap: 4,
	},
})

// A dynamic StyleX style: its value reaches the element as an inline custom
// property, which Glaze must forward beside the class.
const dynamic = stylex.create({
	square: (radius: string) => ({ borderRadius: radius }),
})

const label = (checked: CheckedState) =>
	checked === 'indeterminate' ? 'mixed' : String(checked)

/**
 * `defaultChecked="indeterminate"` and `required`: a press checks a mixed box,
 * and `onCheckedChange(checked, details)` reports it.
 */
export function CheckboxIndeterminate() {
	const [last, setLast] = createSignal('none')
	return (
		<>
			<Checkbox
				label="Select all"
				name="all"
				defaultChecked="indeterminate"
				required
				onCheckedChange={(checked, details) =>
					setLast(`${label(checked)} ${details.reason}`)
				}
			/>
			<Readout name="checkbox">{last()}</Readout>
		</>
	)
}

/** Every look at rest: labeled rows and bare squares, in each state. */
export function CheckboxStates() {
	return (
		<div {...stylex.props(s.column)}>
			<div {...stylex.props(s.stack)}>
				<Checkbox label="Unchecked" />
				<Checkbox label="Checked" defaultChecked />
				<Checkbox label="Mixed" defaultChecked="indeterminate" />
				<Checkbox label="Disabled" disabled />
				<Checkbox label="Disabled checked" disabled defaultChecked />
				<Checkbox label="Read-only" readOnly defaultChecked />
			</div>
			<div {...stylex.props(s.row)}>
				<Checkbox aria-label="Bare unchecked" />
				<Checkbox aria-label="Bare checked" defaultChecked />
				<Checkbox aria-label="Bare mixed" defaultChecked="indeterminate" />
				<Checkbox aria-label="Bare disabled" disabled />
				<Checkbox aria-label="Bare disabled checked" disabled defaultChecked />
				<Checkbox aria-label="Bare read-only" readOnly />
			</div>
		</div>
	)
}

/**
 * In a `Field`: the field's label names the square, its description describes
 * it, `invalid` marks it, `disabled` disables it and `required` marks the
 * label.
 */
export function CheckboxInField() {
	return (
		<DemoColumn width={360}>
			<FieldGroup>
				<Field name="terms" orientation="horizontal" invalid>
					<Checkbox required />
					<FieldLabel>Accept the terms</FieldLabel>
					<FieldError match={true}>You must accept to continue.</FieldError>
				</Field>
				<Field name="news" orientation="horizontal">
					<Checkbox defaultChecked />
					<FieldLabel>Newsletter</FieldLabel>
					<FieldDescription>One email a month.</FieldDescription>
				</Field>
				<Field name="beta" orientation="horizontal" disabled>
					<Checkbox />
					<FieldLabel>Join the beta</FieldLabel>
				</Field>
			</FieldGroup>
		</DemoColumn>
	)
}

/**
 * A choice card's inner parts as `<span>`s: the card is a `<label>`, whose
 * content must be phrasing content with no label inside it. The title (the
 * field's own `FieldLabel`) drops `for`, an attribute only a `<label>` takes;
 * it names the checkbox through `aria-labelledby`.
 */
const asSpan = (props: Record<string, unknown>) => <span {...props} />
const asTitle = (props: Record<string, unknown>) => {
	const rest = omit(props, 'for')
	return <span {...rest} />
}

/**
 * Choice cards: a `FieldLabel` around a whole horizontal `Field` is one
 * bordered target and the only `<label>` (HTML forbids a label inside a label).
 * The field's own `FieldLabel` is the title, a `<span>` through `render` that
 * still names the checkbox; the description or error under it describes it.
 * Every part inside the card renders as a `<span>`.
 */
export function CheckboxChoiceCards() {
	const [last, setLast] = createSignal('none')
	return (
		<DemoColumn width={360}>
			<FieldGroup>
				<FieldLabel>
					<Field name="digest" orientation="horizontal" render={asSpan}>
						<Checkbox onCheckedChange={(checked) => setLast(label(checked))} />
						<FieldLabel render={asTitle}>Email digest</FieldLabel>
						<FieldDescription render={asSpan}>
							A summary every Monday.
						</FieldDescription>
					</Field>
				</FieldLabel>
				<FieldLabel>
					<Field name="terms" orientation="horizontal" invalid render={asSpan}>
						<Checkbox />
						<FieldLabel render={asTitle}>Accept the terms</FieldLabel>
						<FieldError match={true} render={asSpan}>
							You must accept to continue.
						</FieldError>
					</Field>
				</FieldLabel>
				<FieldLabel>
					<Field name="beta" orientation="horizontal" disabled render={asSpan}>
						<Checkbox defaultChecked />
						<FieldLabel render={asTitle}>Join the beta</FieldLabel>
						<FieldDescription render={asSpan}>
							Not available on your plan.
						</FieldDescription>
					</Field>
				</FieldLabel>
			</FieldGroup>
			<Readout name="card">{last()}</Readout>
		</DemoColumn>
	)
}

/**
 * A choice card per state at rest: unchecked, mixed, invalid, disabled
 * (checked) and read-only (checked). Hover, keyboard focus and a press are
 * taken on the first one.
 */
export function CheckboxChoiceCardStates() {
	const card = (
		title: string,
		line: string,
		props: { defaultChecked?: boolean | 'indeterminate'; readOnly?: boolean },
		field: { invalid?: boolean; disabled?: boolean } = {},
	) => (
		<FieldLabel>
			<Field orientation="horizontal" {...field} render={asSpan}>
				<Checkbox {...props} />
				<FieldLabel render={asTitle}>{title}</FieldLabel>
				{field.invalid ? (
					<FieldError match={true} render={asSpan}>
						{line}
					</FieldError>
				) : (
					<FieldDescription render={asSpan}>{line}</FieldDescription>
				)}
			</Field>
		</FieldLabel>
	)
	return (
		<DemoColumn width={360}>
			<FieldGroup>
				{card('Plain', 'A summary every Monday.', {})}
				{card('Mixed', 'Some of the topics.', {
					defaultChecked: 'indeterminate',
				})}
				{card('Invalid', 'You must accept to continue.', {}, { invalid: true })}
				{card(
					'Disabled',
					'Not available on your plan.',
					{ defaultChecked: true },
					{ disabled: true },
				)}
				{card('Read-only', 'Set by your admin.', {
					defaultChecked: true,
					readOnly: true,
				})}
			</FieldGroup>
		</DemoColumn>
	)
}

/**
 * A native form: `name` and `value` submit while checked, nothing while
 * unchecked or mixed, `required` blocks an unchecked box, Reset returns to
 * `defaultChecked` (reason `reset`), and `form` joins a form from outside it.
 */
export function CheckboxForm() {
	const [submitted, setSubmitted] = createSignal('none')
	const [reason, setReason] = createSignal('none')
	return (
		<div {...stylex.props(s.column)}>
			<form
				id="checkbox-form"
				{...stylex.props(s.stack)}
				onSubmit={(event) => {
					event.preventDefault()
					const entries = [...new FormData(event.currentTarget)].map(
						([name, value]) => `${name}=${String(value)}`,
					)
					setSubmitted(entries.join('&') || 'nothing')
				}}
			>
				<Checkbox label="Product updates" name="updates" />
				<Checkbox
					label="Weekly digest"
					name="digest"
					value="weekly"
					defaultChecked
					onCheckedChange={(checked, details) =>
						setReason(`${label(checked)} ${details.reason}`)
					}
				/>
				<Checkbox label="Partly" name="partly" defaultChecked="indeterminate" />
				<Checkbox label="Accept the policy" name="policy" required />
				<Checkbox label="Locked" name="locked" defaultChecked readOnly />
				<Checkbox label="Off" name="off" defaultChecked disabled />
				<div {...stylex.props(s.row)}>
					<button type="submit" {...button({ variant: 'primary' })}>
						Save
					</button>
					<button type="reset" {...button({ variant: 'secondary' })}>
						Reset
					</button>
				</div>
			</form>
			<Checkbox
				label="Outside"
				name="outside"
				form="checkbox-form"
				defaultChecked
			/>
			<Readout name="submitted" label="Submitted">
				{submitted()}
			</Readout>
			<Readout name="reason">{reason()}</Readout>
		</div>
	)
}

/** A `<label for>` outside the square, and a disabling `<fieldset>`. */
export function CheckboxOutsideLabels() {
	const [disabled, setDisabled] = createSignal(true)
	const [submitted, setSubmitted] = createSignal('none')
	return (
		<div {...stylex.props(s.column)}>
			<div {...stylex.props(s.row)}>
				<Checkbox id="checkbox-outside" />
				<label for="checkbox-outside">Remember me</label>
			</div>
			<form
				{...stylex.props(s.column)}
				onSubmit={(event) => {
					event.preventDefault()
					const entries = [...new FormData(event.currentTarget)].map(
						([name, value]) => `${name}=${String(value)}`,
					)
					setSubmitted(entries.join('&') || 'nothing')
				}}
			>
				<fieldset disabled={disabled()}>
					<legend>Sync</legend>
					<Checkbox label="Photos" name="photos" defaultChecked />
					<Checkbox aria-label="Videos" name="videos" defaultChecked />
				</fieldset>
				<div {...stylex.props(s.row)}>
					<button
						type="button"
						{...button({ variant: 'secondary' })}
						onClick={() => setDisabled((value) => !value)}
					>
						Toggle fieldset
					</button>
					<button type="submit" {...button({ variant: 'primary' })}>
						Save
					</button>
				</div>
			</form>
			<Readout name="submitted" label="Submitted">
				{submitted()}
			</Readout>
		</div>
	)
}

/**
 * `controller` from `createCheckboxController()`, outside the checkbox: a
 * button checks it, others mix and clear it, and a status line mirrors the
 * state.
 */
export function CheckboxController() {
	const terms = createCheckboxController()
	const [checked, setChecked] = createSignal<CheckedState>(false)
	const [reason, setReason] = createSignal('none')
	return (
		<div>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => terms.setChecked(true)}
			>
				Check from outside
			</button>
			<p role="status">{label(checked())}</p>
			<Checkbox
				label="Accept terms"
				checked={checked()}
				onCheckedChange={(next, details) => {
					setChecked(next)
					setReason(details.reason)
				}}
				controller={terms}
			/>
			<div {...stylex.props(s.row)}>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => terms.setChecked('indeterminate')}
				>
					Mix from outside
				</button>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => terms.setChecked(false)}
				>
					Clear from outside
				</button>
				<Readout name="reason">{reason()}</Readout>
			</div>
		</div>
	)
}

/**
 * `CheckboxGroup` with a controlled `value` and a group controller: a button
 * picks every row, and a status line mirrors the value.
 */
export function CheckboxGroupValue() {
	const letters = createCheckboxGroupController()
	const [value, setValue] = createSignal<string[]>(['b'])
	return (
		<div>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => letters.setValue(['a', 'b'])}
			>
				Pick all
			</button>
			<p role="status">{value().join(',')}</p>
			<CheckboxGroup
				aria-label="Letters"
				name="letters"
				value={value()}
				onValueChange={setValue}
				controller={letters}
			>
				<CheckboxItem index={0} value="a" label="Alpha" />
				<CheckboxItem index={1} value="b" label="Beta" />
			</CheckboxGroup>
		</div>
	)
}

/**
 * Field's group acceptance matrix in one native form (field.md, "Contract for
 * controls in a Field"): a required group named by its Field; a group with a
 * disabled and a read-only item; a disabled group; a read-only group; an
 * invalid group (its Field's `invalid`); a group inside a disabled
 * `<fieldset>`, named by its legend. Save lists what submits (`name=value`),
 * Reset restores every `defaultValue`.
 */
export function CheckboxGroupForm() {
	const [submitted, setSubmitted] = createSignal('none')
	return (
		<form
			{...stylex.props(s.stack)}
			onSubmit={(event) => {
				event.preventDefault()
				const entries = [...new FormData(event.currentTarget)].map(
					([name, value]) => `${name}=${String(value)}`,
				)
				setSubmitted(entries.join('&') || 'nothing')
			}}
		>
			<Field>
				<FieldLabel>Alerts</FieldLabel>
				<CheckboxGroup name="alerts" required>
					<CheckboxItem index={0} value="email" label="Email" />
					<CheckboxItem index={1} value="sms" label="SMS" />
				</CheckboxGroup>
				<FieldError>Choose at least one alert.</FieldError>
			</Field>
			<CheckboxGroup
				aria-label="Channels"
				name="channels"
				defaultValue={['web', 'mobile', 'push']}
			>
				<CheckboxItem index={0} value="web" label="Web" />
				<CheckboxItem index={1} value="mobile" label="Mobile" disabled />
				<CheckboxItem index={2} value="push" label="Push" readOnly />
			</CheckboxGroup>
			<CheckboxGroup
				aria-label="Backups"
				name="backups"
				disabled
				defaultValue={['photos']}
			>
				<CheckboxItem index={0} value="photos" label="Photos backup" />
				<CheckboxItem index={1} value="mail" label="Mail backup" />
			</CheckboxGroup>
			<CheckboxGroup
				aria-label="Managed"
				name="managed"
				readOnly
				defaultValue={['audit']}
			>
				<CheckboxItem index={0} value="audit" label="Audit log" />
				<CheckboxItem index={1} value="export" label="Export" />
			</CheckboxGroup>
			<Field invalid>
				<FieldLabel>Topics</FieldLabel>
				<CheckboxGroup name="topics">
					<CheckboxItem index={0} value="news" label="News" />
					<CheckboxItem index={1} value="tips" label="Tips" />
				</CheckboxGroup>
				<FieldError match={true}>Pick a topic.</FieldError>
			</Field>
			<fieldset disabled>
				<legend id="checkbox-archive">Archive</legend>
				<CheckboxGroup
					aria-labelledby="checkbox-archive"
					name="archive"
					defaultValue={['old']}
				>
					<CheckboxItem index={0} value="old" label="Old posts" />
					<CheckboxItem index={1} value="drafts" label="Drafts" />
				</CheckboxGroup>
			</fieldset>
			<div {...stylex.props(s.row)}>
				<button type="submit" {...button({ variant: 'primary' })}>
					Save groups
				</button>
				<button type="reset" {...button({ variant: 'secondary' })}>
					Reset groups
				</button>
			</div>
			<Readout name="submitted" label="Submitted">
				{submitted()}
			</Readout>
		</form>
	)
}

const toppings = [
	{ value: 'cheese', label: 'Cheese' },
	{ value: 'mushrooms', label: 'Mushrooms' },
	{ value: 'olives', label: 'Olives' },
	{ value: 'peppers', label: 'Peppers', disabled: true },
]

/**
 * A parent row (`parent`) checks or unchecks the group's enabled rows and is
 * mixed while some are checked; `allValues` gives it its state on the server.
 * Peppers is disabled and stays checked.
 */
export function CheckboxGroupParent() {
	const [value, setValue] = createSignal<string[]>(['cheese', 'peppers'])
	return (
		<div {...stylex.props(s.column)}>
			<DemoColumn>
				<CheckboxGroup
					aria-label="Toppings"
					name="toppings"
					value={value()}
					onValueChange={setValue}
					allValues={toppings.map((topping) => topping.value)}
				>
					<CheckboxItem index={0} parent label="All toppings" />
					<For each={toppings}>
						{(topping, index) => (
							<CheckboxItem
								index={index() + 1}
								value={topping.value}
								label={topping.label}
								disabled={topping.disabled}
							/>
						)}
					</For>
				</CheckboxGroup>
			</DemoColumn>
			<Readout name="value">{value().join(',')}</Readout>
		</div>
	)
}

/** Right to left: the row reads from the right, the square leads. */
export function CheckboxRtl() {
	return (
		<div dir="rtl" {...stylex.props(s.stack)}>
			<Checkbox label="تذكرني" defaultChecked />
			<Checkbox aria-label="موافق" />
		</div>
	)
}

/**
 * Native attributes and handlers on the checkbox: an `id`, `data-*`,
 * `aria-describedby`, an inline `style`; a click or Space handler that calls
 * `preventDefault()` stops the toggle; `render` changes the element.
 */
export function CheckboxNativeProps() {
	const [clicks, setClicks] = createSignal(0)
	const [keys, setKeys] = createSignal('none')
	const [checked, setChecked] = createSignal('false')
	return (
		<div {...stylex.props(s.column)}>
			<p id="checkbox-hint">Locked while a sync runs.</p>
			<Checkbox
				label="Click guarded"
				id="click-guarded"
				data-testid="click-guarded"
				aria-describedby="checkbox-hint"
				style={{ 'margin-inline-start': '4px' }}
				onClick={(event) => {
					setClicks((n) => n + 1)
					event.preventDefault()
				}}
				onCheckedChange={(next) => setChecked(label(next))}
			/>
			<Checkbox
				label="Key guarded"
				onKeyDown={(event) => {
					setKeys(event.key)
					if (event.key === ' ') event.preventDefault()
				}}
				onCheckedChange={(next) => setChecked(label(next))}
			/>
			<Checkbox
				label="Rendered"
				render={(props) => <button {...props} data-testid="rendered" />}
			/>
			<Checkbox
				aria-label="Rounded"
				styles={dynamic.square('2px')}
				style={{ 'margin-inline-start': '4px' }}
			/>
			<Readout name="clicks">{String(clicks())}</Readout>
			<Readout name="keys">{keys()}</Readout>
			<Readout name="checked">{checked()}</Readout>
		</div>
	)
}
