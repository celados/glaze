import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import {
	IconArrowLeft,
	IconArrowRight,
	IconMinus,
	IconPin,
	IconStar,
} from '../../src/components/icons'
import {
	createToggleController,
	createToggleGroupController,
	Toggle,
	ToggleGroup,
} from '../../src/components/toggle'
import { size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { Readout } from './input-story'

// Toggle and ToggleGroup on UI SDK (docs/ui-sdk-migration/components/toggle.md):
// each case is one of UI SDK's documented states with Glaze's look.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
	row: { display: 'flex', alignItems: 'center', gap: size.gap },
})

/**
 * A labeled toggle with a glyph, a pressed one, a label alone and a glyph
 * alone.
 */
export function ToggleDefault() {
	return (
		<div {...stylex.attrs(s.row)}>
			<Toggle label="Pin" icon={IconPin} />
			<Toggle label="Starred" icon={IconStar} defaultPressed />
			<Toggle label="Bold" />
			<Toggle aria-label="Favorite" icon={IconStar} />
		</div>
	)
}

/**
 * Disabled alone (out of the tab order), disabled while pressed, and
 * `focusableWhenDisabled` (reachable, `aria-disabled`, explained by a hint).
 */
export function ToggleDisabled() {
	return (
		<div {...stylex.attrs(s.column)}>
			<div {...stylex.attrs(s.row)}>
				<Toggle label="Archive" disabled />
				<Toggle label="Pinned" icon={IconPin} disabled defaultPressed />
				<Toggle
					label="Lock"
					disabled
					focusableWhenDisabled
					aria-describedby="lock-hint"
				/>
			</div>
			<p id="lock-hint">Only owners can lock a thread.</p>
		</div>
	)
}

/** Each accent's pressed tint and text, and high contrast. */
export function ToggleToned() {
	return (
		<div {...stylex.attrs(s.row)}>
			<Toggle label="Brand" defaultPressed />
			<Toggle label="Danger" color="danger" defaultPressed />
			<Toggle label="Success" color="success" defaultPressed />
			<Toggle label="Gray" color="gray" defaultPressed />
			<Toggle label="High contrast" highContrast defaultPressed />
		</div>
	)
}

/**
 * Controlled with `pressed` / `onPressedChange`, and a controller pressing it
 * from outside (`reason: 'imperative'`).
 */
export function ToggleController() {
	const star = createToggleController()
	const [pressed, setPressed] = createSignal(false)
	const [reason, setReason] = createSignal('none')
	return (
		<div {...stylex.attrs(s.column)}>
			<div {...stylex.attrs(s.row)}>
				<Toggle
					label="Star"
					icon={IconStar}
					controller={star}
					pressed={pressed()}
					onPressedChange={(next, details) => {
						setPressed(next)
						setReason(details.reason)
					}}
				/>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => star.toggle()}
				>
					Toggle from outside
				</button>
			</div>
			<Readout name="pressed">{String(pressed())}</Readout>
			<Readout name="reason">{reason()}</Readout>
		</div>
	)
}

/**
 * One pressed at a time: `deselectable={false}` keeps one alignment pressed
 * once any is; the value mirrors into the page.
 */
export function ToggleGroupSingle() {
	const [value, setValue] = createSignal<string[]>(['start'])
	return (
		<div {...stylex.attrs(s.column)}>
			<ToggleGroup
				aria-label="Text alignment"
				value={value()}
				onValueChange={(next) => setValue(next)}
				deselectable={false}
			>
				<Toggle value="start" label="Start" icon={IconArrowLeft} mirror />
				<Toggle value="center" label="Center" icon={IconMinus} />
				<Toggle value="end" label="End" icon={IconArrowRight} mirror />
			</ToggleGroup>
			<Readout name="value">{value().join(',') || 'none'}</Readout>
		</div>
	)
}

/**
 * Several pressed at once (`multiple`), and a controller clearing them from
 * outside.
 */
export function ToggleGroupMultiple() {
	const formats = createToggleGroupController()
	const [value, setValue] = createSignal<string[]>(['bold'])
	return (
		<div {...stylex.attrs(s.column)}>
			<div {...stylex.attrs(s.row)}>
				<ToggleGroup
					multiple
					aria-label="Text formatting"
					controller={formats}
					value={value()}
					onValueChange={(next) => setValue(next)}
				>
					<Toggle value="bold" label="Bold" />
					<Toggle value="italic" label="Italic" />
					<Toggle value="underline" label="Underline" />
				</ToggleGroup>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => formats.setValue([])}
				>
					Clear formatting
				</button>
			</div>
			<Readout name="value">{value().join(',') || 'none'}</Readout>
		</div>
	)
}

/** `orientation="vertical"`: a column, Up and Down between toggles. */
export function ToggleGroupVertical() {
	return (
		<ToggleGroup
			aria-label="Tool"
			orientation="vertical"
			defaultValue={['pin']}
		>
			<Toggle value="pin" label="Pin" icon={IconPin} />
			<Toggle value="star" label="Star" icon={IconStar} />
		</ToggleGroup>
	)
}

/**
 * A disabled toggle in a group stays reachable with the arrows and ignores
 * presses; a disabled group presses nothing.
 */
export function ToggleGroupDisabled() {
	return (
		<div {...stylex.attrs(s.column)}>
			<ToggleGroup multiple aria-label="Formatting">
				<Toggle value="bold" label="Bold" />
				<Toggle value="italic" label="Italic" disabled />
				<Toggle value="underline" label="Underline" />
			</ToggleGroup>
			<ToggleGroup aria-label="View" disabled defaultValue={['list']}>
				<Toggle value="list" label="List" />
				<Toggle value="grid" label="Grid" />
			</ToggleGroup>
		</div>
	)
}

/** Right to left: the arrows swap, and mirrored glyphs flip. */
export function ToggleRtl() {
	return (
		<div dir="rtl">
			<ToggleGroup aria-label="Direction" defaultValue={['back']}>
				<Toggle value="back" label="Back" icon={IconArrowLeft} mirror />
				<Toggle value="forward" label="Forward" icon={IconArrowRight} mirror />
			</ToggleGroup>
		</div>
	)
}

/**
 * Secondary tile variant (`variant="secondary"`): standalone toggles and a
 * group in neutral, branded (`info`, `danger`, `success`) and high-contrast
 * tones.
 */
export function ToggleSecondary() {
	return (
		<div {...stylex.attrs(s.column)}>
			<div {...stylex.attrs(s.row)}>
				<Toggle variant="secondary" label="Pin" icon={IconPin} />
				<Toggle
					variant="secondary"
					label="Starred"
					icon={IconStar}
					defaultPressed
				/>
			</div>
			<ToggleGroup
				variant="secondary"
				aria-label="Drawing order"
				defaultValue={['subject']}
				deselectable={false}
			>
				<Toggle value="subject" label="Subject first" />
				<Toggle value="background" label="Background first" />
			</ToggleGroup>
			<ToggleGroup
				variant="secondary"
				color="info"
				aria-label="Branded drawing order"
				defaultValue={['subject']}
				deselectable={false}
			>
				<Toggle value="subject" label="Subject first (info)" />
				<Toggle value="background" label="Background first (info)" />
			</ToggleGroup>
			<div {...stylex.attrs(s.row)}>
				<Toggle
					variant="secondary"
					color="danger"
					label="Danger"
					defaultPressed
				/>
				<Toggle
					variant="secondary"
					color="success"
					label="Success"
					defaultPressed
				/>
				<Toggle
					variant="secondary"
					color="info"
					highContrast
					label="High contrast"
					defaultPressed
				/>
			</div>
		</div>
	)
}
