import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show } from 'solid-js'

import { Checkbox } from '../../src/components/checkbox'
import { DatePicker } from '../../src/components/date-picker'
import {
	Field,
	FieldControl,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from '../../src/components/field'
import {
	IconEye,
	IconEyeOff,
	IconGlobe,
	IconLock,
	IconMail,
	IconSearch,
	IconUser,
	IconX,
} from '../../src/components/icons'
import {
	PasswordInput,
	PasswordInputControl,
	PasswordInputToggle,
} from '../../src/components/password-input'
import {
	Select,
	SelectContent,
	SelectTrigger,
} from '../../src/components/select'
import { Switch } from '../../src/components/switch'
import { size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { DemoColumn } from '../previews/demo-column'
import { Readout } from './input-story'

// Field on UI SDK (docs/ui-sdk-migration/components/field.md): each case is one
// of UI SDK's documented Field behaviors (node_modules/@ui-sdk/solid/docs/
// components/field.md) with Glaze's look. The FF docs sections are
// ./field-docs.tsx; the e2e is tests/storybook/field.spec.ts and
// tests/conformance/field.contract.ts.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
	row: { display: 'flex', alignItems: 'center', gap: size.gap },
	messages: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		width: 288,
	},
})

const dynamic = stylex.create({
	width: (width: string) => ({ width }),
})

const formEntries = (form: HTMLFormElement) =>
	[...new FormData(form)]
		.map(([name, value]) => `${name}=${String(value)}`)
		.join('&') || 'nothing'

function Actions() {
	return (
		<div {...stylex.props(s.row)}>
			<button type="submit" {...button({ variant: 'primary' })}>
				Save
			</button>
			<button type="reset" {...button({ variant: 'secondary' })}>
				Reset
			</button>
		</div>
	)
}

/**
 * Label, control and description; a required field marked on its label; a
 * disabled field.
 */
export function FieldParts() {
	return (
		<DemoColumn>
			<FieldGroup>
				<Field>
					<FieldLabel>Email</FieldLabel>
					<FieldControl type="email" placeholder="you@example.com" />
					<FieldDescription>We only use it for receipts.</FieldDescription>
				</Field>
				<Field>
					<FieldLabel>Project name</FieldLabel>
					<FieldControl required placeholder="Analytical Engine" />
				</Field>
				<Field disabled>
					<FieldLabel>Workspace</FieldLabel>
					<FieldControl defaultValue="celados" icon={IconMail} />
					<FieldDescription>Managed by your admin.</FieldDescription>
				</Field>
			</FieldGroup>
		</DemoColumn>
	)
}

/**
 * Native validation: errors stay hidden until a submit, the first invalid
 * control takes focus, messages per validity key or the browser's own, and they
 * update as the value changes. Reset hides them again.
 */
export function FieldValidation() {
	const [submitted, setSubmitted] = createSignal('none')
	return (
		<DemoColumn>
			<form
				novalidate={false}
				{...stylex.props(s.column)}
				onSubmit={(event) => {
					event.preventDefault()
					setSubmitted(formEntries(event.currentTarget))
				}}
			>
				<FieldGroup>
					<Field name="email">
						<FieldLabel>Email</FieldLabel>
						<FieldControl
							type="email"
							required
							placeholder="hollis@example.com"
						/>
						<FieldDescription>
							We'll send you a confirmation link.
						</FieldDescription>
						<FieldError match="valueMissing">
							Enter your email address.
						</FieldError>
						<FieldError match="typeMismatch">
							Enter an email address like hollis@example.com.
						</FieldError>
					</Field>
					<Field name="website">
						<FieldLabel>Website</FieldLabel>
						<FieldControl
							type="url"
							required
							placeholder="https://example.com"
						/>
						<FieldError />
					</Field>
				</FieldGroup>
				<Actions />
				<Readout name="submitted" label="Submitted">
					{submitted()}
				</Readout>
			</form>
		</DemoColumn>
	)
}

/**
 * An error from the app (a server reply): `invalid` shows it now, and clearing
 * it on the next edit returns the field to the browser's validation.
 */
export function FieldServerError() {
	const [serverError, setServerError] = createSignal<string | null>(
		'That handle is taken.',
	)
	return (
		<DemoColumn>
			<div {...stylex.props(s.column)}>
				<Field name="handle" invalid={serverError() ? true : undefined}>
					<FieldLabel>Handle</FieldLabel>
					<FieldControl
						defaultValue="ada"
						onInput={() => setServerError(null)}
					/>
					<Show when={serverError()}>
						{(message) => <FieldError match>{message()}</FieldError>}
					</Show>
				</Field>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => setServerError('That handle is reserved.')}
				>
					Reject handle
				</button>
			</div>
		</DemoColumn>
	)
}

/**
 * Other native controls through `render`: a textarea that grows from three
 * lines to ten, and a native select.
 */
export function FieldControls() {
	return (
		<DemoColumn>
			<FieldGroup>
				<Field name="notes">
					<FieldLabel>Notes</FieldLabel>
					<FieldControl
						render={(props) => <textarea {...props} />}
						placeholder="Write to us…"
						defaultValue={Array.from(
							{ length: 14 },
							(_, i) => `Line ${i + 1}`,
						).join('\n')}
					/>
				</Field>
				<Field name="short">
					<FieldLabel>Summary</FieldLabel>
					<FieldControl render={(props) => <textarea {...props} />} />
				</Field>
				<Field name="department">
					<FieldLabel>Department</FieldLabel>
					<FieldControl render={(props) => <select {...props} />}>
						<option value="design">Design</option>
						<option value="engineering">Engineering</option>
					</FieldControl>
				</Field>
			</FieldGroup>
		</DemoColumn>
	)
}

/**
 * Glaze's Switch and Select inside a field: the field's label names them, its
 * description describes them, a label press toggles the switch (and opens the
 * select, as UI SDK's FieldLabel activates its control), and the field's
 * `disabled` and `invalid` reach them.
 */
export function FieldWithControls(props: {
	disabled: boolean
	invalid: boolean
}) {
	const [submitted, setSubmitted] = createSignal('none')
	return (
		<DemoColumn width={320}>
			<form
				{...stylex.props(s.column)}
				onSubmit={(event) => {
					event.preventDefault()
					setSubmitted(formEntries(event.currentTarget))
				}}
			>
				<FieldGroup>
					<Field
						name="mfa"
						orientation="horizontal"
						disabled={props.disabled}
						invalid={props.invalid || undefined}
					>
						<Switch />
						<FieldLabel>Two-factor authentication</FieldLabel>
						<FieldDescription>
							Ask for a code when you sign in.
						</FieldDescription>
						<FieldError match={props.invalid}>
							Required by your workspace.
						</FieldError>
					</Field>
					<Field
						name="visibility"
						disabled={props.disabled}
						invalid={props.invalid || undefined}
					>
						<FieldLabel>Visibility</FieldLabel>
						<Select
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
						<FieldError match={props.invalid}>Pick who can see it.</FieldError>
					</Field>
				</FieldGroup>
				<Actions />
				<Readout name="submitted" label="Submitted">
					{submitted()}
				</Readout>
			</form>
		</DemoColumn>
	)
}

/**
 * A disabling `<fieldset>` around fields: their controls are disabled, their
 * parts marked, and their values leave the form.
 */
export function FieldInFieldset() {
	const [disabled, setDisabled] = createSignal(true)
	const [submitted, setSubmitted] = createSignal('none')
	return (
		<DemoColumn>
			<form
				{...stylex.props(s.column)}
				onSubmit={(event) => {
					event.preventDefault()
					setSubmitted(formEntries(event.currentTarget))
				}}
			>
				<fieldset disabled={disabled()} {...stylex.props(s.column)}>
					<legend>Billing</legend>
					<Field name="company">
						<FieldLabel>Company</FieldLabel>
						<FieldControl defaultValue="Celados" />
					</Field>
				</fieldset>
				<Field name="city">
					<FieldLabel>City</FieldLabel>
					<FieldControl defaultValue="Lisbon" />
				</Field>
				<div {...stylex.props(s.row)}>
					<button
						type="button"
						{...button({ variant: 'secondary' })}
						onClick={() => setDisabled((value) => !value)}
					>
						{disabled() ? 'Enable billing' : 'Disable billing'}
					</button>
					<button type="submit" {...button({ variant: 'primary' })}>
						Save
					</button>
				</div>
				<Readout name="submitted" label="Submitted">
					{submitted()}
				</Readout>
			</form>
		</DemoColumn>
	)
}

/** Right to left: the glyph and the text start at the right. */
export function FieldRtl() {
	return (
		<div dir="rtl">
			<DemoColumn>
				<Field>
					<FieldLabel>البريد الإلكتروني</FieldLabel>
					<FieldControl type="email" icon={IconMail} />
					<FieldDescription>نستخدمه للإيصالات فقط.</FieldDescription>
				</Field>
			</DemoColumn>
		</div>
	)
}

/**
 * Native attributes, handlers and `render` reach each part's host; a dynamic
 * StyleX `styles` value lands beside the app's `style`.
 */
export function FieldNativeProps() {
	const [keys, setKeys] = createSignal(0)
	return (
		<DemoColumn width={320}>
			<Field
				id="native-field"
				data-probe="field"
				class="app-field"
				style={{ 'padding-block': '2px' }}
			>
				<FieldLabel data-probe="label" class="app-label">
					Native
				</FieldLabel>
				<FieldControl
					id="native-control"
					data-probe="control"
					class="app-control"
					aria-describedby="native-extra"
					styles={dynamic.width('240px')}
					style={{ 'min-width': '200px' }}
					onKeyDown={(event) => {
						setKeys((count) => count + 1)
						if (event.key === 'x') event.preventDefault()
					}}
				/>
				<FieldDescription data-probe="description">
					Typed keys are counted.
				</FieldDescription>
				<FieldError
					match
					data-probe="error"
					render={(props) => <p {...props} />}
				>
					Always shown.
				</FieldError>
			</Field>
			<p id="native-extra">An extra description.</p>
			<Readout name="keys">{String(keys())}</Readout>
		</DemoColumn>
	)
}

const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const fieldCopy = {
	emailDescription: 'We only use it for sign-in links.',
	emailError: 'Enter a valid email address.',
	handleDescription: 'Letters, numbers and dashes.',
	handleError: 'That handle is taken.',
	inviteError: 'Invite codes have seven characters.',
}

/**
 * Glaze's decorations on single-line controls: a leading icon, the success tick
 * (a name long enough), an icon with a description and an app error, a reveal
 * action inside the box, a visually hidden label with a trailing glyph, and a
 * text suffix.
 */
export function FieldDecorations() {
	const [values, setValues] = createSignal({
		name: 'Ada Lovelace',
		email: 'ada@',
		password: 'difference-engine',
		search: '',
		slug: 'northwind',
	})
	const [reveal, setReveal] = createSignal(false)
	const [taken, setTaken] = createSignal(false)
	const set =
		(key: keyof ReturnType<typeof values>) =>
		(event: { currentTarget: HTMLInputElement }) =>
			setValues((all) => ({ ...all, [key]: event.currentTarget.value }))
	const emailError = () =>
		values().email && !emailPattern.test(values().email)
			? fieldCopy.emailError
			: undefined
	return (
		<DemoColumn>
			<FieldGroup>
				<Field name="name" success={values().name.trim().length > 1}>
					<FieldLabel>Full name</FieldLabel>
					<FieldControl
						icon={IconUser}
						value={values().name}
						onInput={set('name')}
					/>
				</Field>
				<Field
					name="email"
					success={!emailError() && values().email.length > 0}
					invalid={emailError() ? true : undefined}
				>
					<FieldLabel>Email</FieldLabel>
					<FieldControl
						type="email"
						icon={IconMail}
						placeholder="you@example.com"
						value={values().email}
						onInput={set('email')}
					/>
					<FieldDescription>{fieldCopy.emailDescription}</FieldDescription>
					<FieldError match={!!emailError()}>{emailError()}</FieldError>
				</Field>
				<Field name="password">
					<FieldLabel>Password</FieldLabel>
					<FieldControl
						type={reveal() ? 'text' : 'password'}
						icon={IconLock}
						value={values().password}
						onInput={set('password')}
						action={{
							label: reveal() ? 'Hide password' : 'Show password',
							icon: reveal() ? IconEyeOff : IconEye,
							pressed: reveal(),
							onClick: () => setReveal((value) => !value),
						}}
					/>
				</Field>
				<Field name="search">
					<FieldLabel visuallyHidden>Search</FieldLabel>
					<FieldControl
						placeholder="Search the docs"
						trailingIcon={IconSearch}
						value={values().search}
						onInput={set('search')}
					/>
				</Field>
				<Field name="handle" success invalid={taken() ? true : undefined}>
					<FieldLabel>Handle</FieldLabel>
					<FieldControl defaultValue="ada" trailingIcon={IconGlobe} />
					<FieldError match={taken()}>{fieldCopy.handleError}</FieldError>
				</Field>
				<button
					type="button"
					aria-pressed={taken() ? 'true' : 'false'}
					{...button({ variant: 'secondary' })}
					onClick={() => setTaken((value) => !value)}
				>
					Mark handle taken
				</button>
				<Field name="slug">
					<FieldLabel>Workspace URL</FieldLabel>
					<FieldControl
						value={values().slug}
						onInput={set('slug')}
						suffix=".northwind.app"
					/>
				</Field>
				<Field disabled>
					<FieldLabel>Company</FieldLabel>
					<FieldControl icon={IconUser} defaultValue="Analytical Engines" />
				</Field>
			</FieldGroup>
		</DemoColumn>
	)
}

/**
 * An action beside the label (Glaze addition): a link and a
 * button on the label's row, outside the `<label>`, above a password with its
 * reveal action (the old PasswordInput scenario); a visually hidden label keeps
 * its action.
 */
export function FieldLabelAction() {
	const [forgot, setForgot] = createSignal(0)
	const [reveal, setReveal] = createSignal(false)
	return (
		<DemoColumn>
			<FieldGroup>
				<Field name="email">
					<FieldLabel
						action={{
							label: 'Use phone',
							render: (props) => <a href="#use-phone" {...props} />,
						}}
					>
						Email
					</FieldLabel>
					<FieldControl
						type="email"
						icon={IconMail}
						defaultValue="ada@example.com"
					/>
				</Field>
				<Field name="password">
					<FieldLabel
						action={{
							label: 'Forgot password?',
							onClick: () => setForgot((count) => count + 1),
						}}
					>
						Password
					</FieldLabel>
					<FieldControl
						type={reveal() ? 'text' : 'password'}
						icon={IconLock}
						defaultValue="difference-engine"
						action={{
							label: reveal() ? 'Hide password' : 'Show password',
							icon: reveal() ? IconEyeOff : IconEye,
							pressed: reveal(),
							onClick: () => setReveal((value) => !value),
						}}
					/>
				</Field>
				<Field name="code">
					<FieldLabel
						visuallyHidden
						action={{
							label: 'Where is my code?',
							render: (props) => <a href="#codes" {...props} />,
						}}
					>
						Recovery code
					</FieldLabel>
					<FieldControl placeholder="Recovery code" />
				</Field>
				<Readout name="forgot">{String(forgot())}</Readout>
			</FieldGroup>
		</DemoColumn>
	)
}

/**
 * Messages: a description that stays while the app's error shows beside it, and
 * a reserved message line, so an error appearing moves nothing below.
 */
export function FieldMessages() {
	const [taken, setTaken] = createSignal(false)
	const [code, setCode] = createSignal('')
	const inviteError = () =>
		code() && code().length < 7 ? fieldCopy.inviteError : undefined
	return (
		<div {...stylex.props(s.messages)}>
			<button
				type="button"
				aria-pressed={taken() ? 'true' : 'false'}
				onClick={() => setTaken((value) => !value)}
			>
				Toggle error
			</button>
			<Field name="handle" invalid={taken() ? true : undefined}>
				<FieldLabel>Handle</FieldLabel>
				<FieldControl placeholder="@ada" />
				<FieldDescription>{fieldCopy.handleDescription}</FieldDescription>
				<FieldError match={taken()}>{fieldCopy.handleError}</FieldError>
			</Field>
			<Field
				name="invite"
				reserveMessage
				invalid={inviteError() ? true : undefined}
			>
				<FieldLabel>Invite code</FieldLabel>
				<FieldControl
					placeholder="ABC-123"
					value={code()}
					onInput={(event) => setCode(event.currentTarget.value)}
				/>
				<FieldError match={!!inviteError()}>{inviteError()}</FieldError>
			</Field>
			<p data-probe="below">Content below the fields</p>
		</div>
	)
}

/**
 * Several errors from a form library or a schema validator: the app collapses
 * duplicate messages and renders one `FieldError` per message.
 */
export function FieldMultipleErrors() {
	const issues = [
		{ message: 'At least 8 characters.' },
		{ message: 'At least 8 characters.' },
		{ message: 'Add a number.' },
	]
	const messages = [...new Set(issues.map((issue) => issue.message))]
	return (
		<DemoColumn>
			<FieldGroup>
				<Field name="password" invalid>
					<FieldLabel>Password</FieldLabel>
					<FieldControl type="password" defaultValue="abc" />
					<For each={messages}>
						{(message) => <FieldError match>{message}</FieldError>}
					</For>
				</Field>
				<Field name="name" invalid>
					<FieldLabel>Name</FieldLabel>
					<FieldControl />
					<FieldError match>Required.</FieldError>
				</Field>
			</FieldGroup>
		</DemoColumn>
	)
}

/**
 * Orientation: a checkbox beside its label, beside its label and description
 * (the text column), and a responsive field that is a row in a 28rem group (a
 * switch at the end, after its text) and a column in a narrower one.
 */
export function FieldOrientation() {
	return (
		<div {...stylex.props(s.column)}>
			<DemoColumn width={480}>
				<FieldGroup>
					<Field name="remember" orientation="horizontal">
						<Checkbox />
						<FieldLabel>Remember me</FieldLabel>
					</Field>
					<Field name="newsletter" orientation="horizontal">
						<Checkbox />
						<FieldLabel>Newsletter</FieldLabel>
						<FieldDescription>One email a month.</FieldDescription>
					</Field>
					<Field name="notifications" orientation="responsive">
						<FieldLabel>Notifications</FieldLabel>
						<FieldDescription>Push alerts on this device.</FieldDescription>
						<Switch />
					</Field>
				</FieldGroup>
			</DemoColumn>
			<DemoColumn width={320}>
				<FieldGroup>
					<Field name="digest" orientation="responsive">
						<FieldLabel>Digest</FieldLabel>
						<FieldDescription>A summary every Monday.</FieldDescription>
						<Switch />
					</Field>
				</FieldGroup>
			</DemoColumn>
		</div>
	)
}

/**
 * Disabled actions: a field's `disabled` (and a read-only control) disables the
 * action in its box; an action's own `disabled` on a link (`render`) leaves the
 * tab order and cancels its navigation; a disabled field disables its label's
 * action.
 */
export function FieldActions() {
	const [clears, setClears] = createSignal(0)
	const [opens, setOpens] = createSignal(0)
	const clear = {
		label: 'Clear',
		icon: IconX,
		onClick: () => setClears((count) => count + 1),
	}
	return (
		<DemoColumn>
			<FieldGroup>
				<Field name="live">
					<FieldLabel>Live</FieldLabel>
					<FieldControl defaultValue="Ada" action={clear} />
				</Field>
				<Field name="off" disabled>
					<FieldLabel
						action={{
							label: 'Why?',
							onClick: () => setOpens((count) => count + 1),
						}}
					>
						Disabled
					</FieldLabel>
					<FieldControl defaultValue="Ada" action={clear} />
				</Field>
				<Field name="fixed">
					<FieldLabel>Read-only</FieldLabel>
					<FieldControl readonly defaultValue="Ada" action={clear} />
				</Field>
				<Field name="link">
					<FieldLabel>Link action</FieldLabel>
					<FieldControl
						defaultValue="ada"
						action={{
							label: 'Open profile',
							disabled: true,
							onClick: () => setOpens((count) => count + 1),
							render: (props) => <a href="#profile" {...props} />,
						}}
					/>
				</Field>
				<Field name="label-link" disabled>
					<FieldLabel
						action={{
							label: 'Help',
							onClick: () => setOpens((count) => count + 1),
							render: (props) => <a href="#help" {...props} />,
						}}
					>
						Disabled with a link
					</FieldLabel>
					<FieldControl />
				</Field>
				<Readout name="clears">{String(clears())}</Readout>
				<Readout name="opens">{String(opens())}</Readout>
			</FieldGroup>
		</DemoColumn>
	)
}

/**
 * A textarea in a decorated box: with the field's `success` (and `false`, which
 * is the same as none), and with an icon; the glyphs sit on its first line.
 */
export function FieldTextareaSuccess() {
	const lines = (count: number) =>
		Array.from({ length: count }, (_, i) => `Line ${i + 1}`).join('\n')
	return (
		<DemoColumn>
			<FieldGroup>
				<Field name="plain">
					<FieldLabel>Plain</FieldLabel>
					<FieldControl render={(props) => <textarea {...props} />} />
				</Field>
				<Field name="unsuccessful" success={false}>
					<FieldLabel>Success false</FieldLabel>
					<FieldControl render={(props) => <textarea {...props} />} />
				</Field>
				<Field name="bio" success>
					<FieldLabel>Bio</FieldLabel>
					<FieldControl
						icon={IconUser}
						render={(props) => <textarea {...props} />}
					/>
				</Field>
				<Field name="long" success>
					<FieldLabel>Long</FieldLabel>
					<FieldControl
						render={(props) => <textarea {...props} />}
						defaultValue={lines(14)}
					/>
				</Field>
			</FieldGroup>
		</DemoColumn>
	)
}

/**
 * Reserved message lines at both sizes: `reserveMessage` (one line) with a
 * one-line error, and `reserveMessage={2}` with a two-line error and with a
 * one-line error (which keeps the second line).
 */
export function FieldReserve() {
	const [shown, setShown] = createSignal(false)
	const block = (fieldSize: 'default' | 'compact') => (
		<div data-case={fieldSize} {...stylex.props(s.messages)}>
			<Field
				name={`one-${fieldSize}`}
				size={fieldSize}
				reserveMessage
				invalid={shown() || undefined}
			>
				<FieldLabel>One line</FieldLabel>
				<FieldControl />
				<FieldError match={shown()}>Required.</FieldError>
			</Field>
			<Field
				name={`two-${fieldSize}`}
				size={fieldSize}
				reserveMessage={2}
				invalid={shown() || undefined}
			>
				<FieldLabel>Two lines</FieldLabel>
				<FieldControl />
				<FieldError match={shown()}>
					This invite code has expired; ask the workspace owner for a new one.
				</FieldError>
			</Field>
			<Field
				name={`short-${fieldSize}`}
				size={fieldSize}
				reserveMessage={2}
				invalid={shown() || undefined}
			>
				<FieldLabel>Two lines, short error</FieldLabel>
				<FieldControl />
				<FieldError match={shown()}>Required.</FieldError>
			</Field>
			<p data-probe={`below-${fieldSize}`}>Content below the fields</p>
		</div>
	)
	return (
		<div {...stylex.props(s.column)}>
			<button
				type="button"
				aria-pressed={shown() ? 'true' : 'false'}
				onClick={() => setShown((value) => !value)}
			>
				Toggle errors
			</button>
			<div {...stylex.props(s.row)}>
				{block('default')}
				{block('compact')}
			</div>
		</div>
	)
}

/**
 * Glaze's Select in a field takes its box from the control frame: the field's
 * success tick beside the chevron, its invalid tint, its `disabled` and the
 * select's own, a reserved message line, and a horizontal row.
 */
export function FieldSelect() {
	const [invalid, setInvalid] = createSignal(false)
	const items = [
		{ value: 'team', label: 'Team' },
		{ value: 'private', label: 'Private' },
	]
	const select = (disabled?: boolean) => (
		<Select defaultValue="team" items={items} disabled={disabled}>
			<SelectTrigger />
			<SelectContent />
		</Select>
	)
	return (
		<DemoColumn width={360}>
			<FieldGroup>
				<Field name="visibility" success reserveMessage>
					<FieldLabel>Visibility</FieldLabel>
					{select()}
				</Field>
				<Field name="audience" reserveMessage invalid={invalid() || undefined}>
					<FieldLabel>Audience</FieldLabel>
					{select()}
					<FieldError match={invalid()}>Pick an audience.</FieldError>
				</Field>
				<p data-probe="below">Content below the fields</p>
				<Field name="locked" disabled>
					<FieldLabel>Locked by the field</FieldLabel>
					{select()}
				</Field>
				<Field name="own">
					<FieldLabel>Locked by the select</FieldLabel>
					{select(true)}
				</Field>
				<Field name="row" orientation="horizontal">
					<FieldLabel>Row</FieldLabel>
					{select()}
				</Field>
				<button
					type="button"
					aria-pressed={invalid() ? 'true' : 'false'}
					onClick={() => setInvalid((value) => !value)}
				>
					Toggle audience error
				</button>
			</FieldGroup>
		</DemoColumn>
	)
}

/**
 * Editorial underline variant (`variant="underline"`): bottom 1px rule
 * only, darkened on focus / `:focus-within`, across text, decorated, textarea
 * and Select fields.
 */
export function FieldUnderline() {
	const roles = [
		{ value: 'founder', label: 'Founder' },
		{ value: 'engineer', label: 'Engineer' },
		{ value: 'designer', label: 'Designer' },
	]
	return (
		<DemoColumn width={360}>
			<FieldGroup>
				<Field name="name" variant="underline">
					<FieldLabel>Full name</FieldLabel>
					<FieldControl placeholder="Ada Lovelace" />
				</Field>
				<Field name="workspace" variant="underline">
					<FieldLabel>Workspace</FieldLabel>
					<FieldControl placeholder="northwind" suffix=".celados.com" />
				</Field>
				<Field name="role" variant="underline">
					<FieldLabel>Role</FieldLabel>
					<Select defaultValue="founder" items={roles}>
						<SelectTrigger />
						<SelectContent />
					</Select>
				</Field>
				<Field name="notes" variant="underline">
					<FieldLabel>Notes</FieldLabel>
					<FieldControl
						placeholder="Tell us about your team…"
						render={(props) => <textarea {...props} />}
					/>
				</Field>
				<Field name="email" variant="underline" invalid>
					<FieldLabel>Work email</FieldLabel>
					<FieldControl defaultValue="ada@" />
					<FieldError match>Enter a valid work email.</FieldError>
				</Field>
				<Field name="region" variant="underline" disabled>
					<FieldLabel>Region</FieldLabel>
					<FieldControl defaultValue="Europe" />
				</Field>
			</FieldGroup>
		</DemoColumn>
	)
}

/**
 * Editorial underline form mixing email, password, select and date picker —
 * every ControlFrame control inherits `variant="underline"` from its `Field`.
 */
export function FieldUnderlineForm() {
	const roles = [
		{ value: 'founder', label: 'Founder' },
		{ value: 'engineer', label: 'Engineer' },
		{ value: 'designer', label: 'Designer' },
	]
	return (
		<DemoColumn width={360}>
			<FieldGroup>
				<Field name="email" variant="underline">
					<FieldLabel>Work email</FieldLabel>
					<FieldControl type="email" placeholder="ada@celados.com" />
				</Field>
				<Field name="password" variant="underline">
					<FieldLabel>Password</FieldLabel>
					<PasswordInput>
						<PasswordInputControl placeholder="Enter password" />
						<PasswordInputToggle />
					</PasswordInput>
				</Field>
				<Field name="role" variant="underline">
					<FieldLabel>Role</FieldLabel>
					<Select defaultValue="engineer" items={roles}>
						<SelectTrigger />
						<SelectContent />
					</Select>
				</Field>
				<Field name="startDate" variant="underline">
					<FieldLabel>Start date</FieldLabel>
					<DatePicker
						defaultValue="2026-12-10"
						placeholder="YYYY-MM-DD"
						clearable
					/>
				</Field>
			</FieldGroup>
		</DemoColumn>
	)
}
