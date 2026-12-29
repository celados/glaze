import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { createSwitchController, Switch } from '../../src/components/switch'
import { size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { Readout } from './input-story'

// Glaze-only states of Switch on UI SDK (docs/ui-sdk-migration/components/switch.md):
// each is one of UI SDK's documented Switch behaviors with Glaze's look.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
	row: { display: 'flex', alignItems: 'center', gap: size.gap },
})

// A dynamic StyleX style: its value reaches the element as an inline custom
// property, which Glaze must forward beside the class.
const dynamic = stylex.create({
	track: (width: string) => ({ width }),
})

/**
 * No `label`: bare tracks named by `aria-label`, one disabled between two, and
 * a disabled one that is on.
 */
export function SwitchBare() {
	return (
		<div {...stylex.props(s.row)}>
			<Switch aria-label="Bluetooth" />
			<Switch aria-label="Hotspot" disabled />
			<Switch aria-label="Location" defaultChecked />
			<Switch aria-label="Roaming" disabled defaultChecked />
		</div>
	)
}

/** `readOnly`: focusable and submitted, presses and drags change nothing. */
export function SwitchReadOnly() {
	return (
		<Switch label="Encrypt backups" name="encrypt" defaultChecked readOnly />
	)
}

/**
 * A native form: `name` and `value` submit while on, nothing while off,
 * `required` blocks an off switch, and Reset returns to `defaultChecked`
 * through `onCheckedChange` (reason `reset`).
 */
export function SwitchForm() {
	const [submitted, setSubmitted] = createSignal('none')
	const [reason, setReason] = createSignal('none')
	return (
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
			<Switch label="Product updates" name="updates" />
			<Switch
				label="Weekly digest"
				name="digest"
				value="weekly"
				defaultChecked
				onCheckedChange={(checked, details) =>
					setReason(`${checked} ${details.reason}`)
				}
			/>
			<Switch label="Accept the policy" name="policy" required />
			<div {...stylex.props(s.row)}>
				<button type="submit" {...button({ variant: 'primary' })}>
					Save
				</button>
				<button type="reset" {...button({ variant: 'secondary' })}>
					Reset
				</button>
			</div>
			<Readout name="submitted" label="Submitted">
				{submitted()}
			</Readout>
			<Readout name="reason">{reason()}</Readout>
		</form>
	)
}

/**
 * A switch named by a `<label for>` outside it, and switches in a `<fieldset>`
 * that "Disable sharing" disables: they look and act disabled and leave the
 * form's data, as UI SDK documents for a disabled fieldset.
 */
export function SwitchOutsideLabels() {
	const [disabled, setDisabled] = createSignal(true)
	const [submitted, setSubmitted] = createSignal('none')
	return (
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
			<div {...stylex.props(s.row)}>
				<label for="airplane-mode">Airplane mode</label>
				<Switch id="airplane-mode" name="airplane" />
			</div>
			<fieldset disabled={disabled()} {...stylex.props(s.column)}>
				<legend>Sharing</legend>
				<Switch label="Share location" name="location" defaultChecked />
				<Switch aria-label="Share contacts" name="contacts" />
			</fieldset>
			<Switch label="Disabled on its own" name="own" disabled />
			<div {...stylex.props(s.row)}>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => setDisabled((value) => !value)}
				>
					{disabled() ? 'Enable sharing' : 'Disable sharing'}
				</button>
				<button type="submit" {...button({ variant: 'primary' })}>
					Save
				</button>
			</div>
			<Readout name="submitted" label="Submitted">
				{submitted()}
			</Readout>
		</form>
	)
}

/**
 * `controller` from `createSwitchController()`: a button outside the switch
 * toggles it; `checked` / `onCheckedChange` mirror the state into the page.
 */
export function SwitchController() {
	const wifi = createSwitchController()
	const [checked, setChecked] = createSignal(true)
	const [reason, setReason] = createSignal('none')
	return (
		<div {...stylex.props(s.column)}>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => wifi.toggle()}
			>
				Toggle from outside
			</button>
			<Switch
				label="Wi-Fi"
				controller={wifi}
				checked={checked()}
				onCheckedChange={(next, details) => {
					setChecked(next)
					setReason(details.reason)
				}}
			/>
			<Readout name="checked">{String(checked())}</Readout>
			<Readout name="reason">{reason()}</Readout>
		</div>
	)
}

/**
 * Saving before the change shows: `details.cancel()` keeps the value while a
 * save runs, then the controller commits it (`reason: 'imperative'`).
 */
export function SwitchSaving() {
	const backups = createSwitchController()
	const [saving, setSaving] = createSignal(false)
	let pending = false
	return (
		<div {...stylex.props(s.column)}>
			<Switch
				label="Automatic backups"
				controller={backups}
				aria-busy={saving() ? 'true' : 'false'}
				onCheckedChange={(next, details) => {
					if (details.reason === 'imperative') return
					details.cancel()
					if (pending) return
					pending = true
					setSaving(true)
					setTimeout(() => {
						pending = false
						backups.setChecked(next, { reason: 'imperative' })
						setSaving(false)
					}, 400)
				}}
			/>
			<Readout name="saving">{String(saving())}</Readout>
		</div>
	)
}

/** Right to left: the thumb travels toward the start, and the drag follows it. */
export function SwitchRtl() {
	return (
		<div dir="rtl" {...stylex.props(s.column)}>
			<Switch label="مزامنة" />
			<Switch label="إشعارات" defaultChecked />
		</div>
	)
}

/**
 * Native attributes and handlers land on the switch (the `<button>`), the app's
 * handler first; `render` is the only way to change its element.
 */
export function SwitchNativeProps() {
	const [keys, setKeys] = createSignal('none')
	return (
		<div {...stylex.props(s.column)}>
			<Switch
				id="native-switch"
				data-testid="native-switch"
				label="Sync"
				style={{ 'margin-inline-start': '4px' }}
				onKeyDown={(event) => setKeys(event.key)}
			/>
			<Switch
				label="Blocked by the app"
				onPointerDown={(event) => event.preventDefault()}
				onClick={(event) => event.preventDefault()}
			/>
			<Switch
				aria-label="Blocked bare"
				onPointerDown={(event) => event.preventDefault()}
				onClick={(event) => event.preventDefault()}
			/>
			<Switch
				label="Rendered"
				render={(props) => <button {...props} data-testid="rendered-switch" />}
			/>
			<Readout name="keys">{keys()}</Readout>
		</div>
	)
}

/**
 * `styles` with a dynamic StyleX value: the track follows the value as it
 * changes, beside the app's own `style` (an object, or a function of the
 * switch's state).
 */
export function SwitchDynamicStyles() {
	const [wide, setWide] = createSignal(false)
	const width = () => (wide() ? '48px' : '40px')
	return (
		<div {...stylex.props(s.column)}>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => setWide((value) => !value)}
			>
				Widen
			</button>
			<Switch
				label="Object style"
				styles={dynamic.track(width())}
				style={{ 'margin-inline-start': '6px' }}
			/>
			<Switch
				label="Function style"
				styles={dynamic.track(width())}
				style={(state) => ({
					'margin-inline-start': state.checked ? '10px' : '8px',
				})}
			/>
		</div>
	)
}
