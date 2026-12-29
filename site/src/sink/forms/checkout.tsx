import { Checkbox } from '@celados/glaze/checkbox'
import {
	Field,
	FieldControl,
	FieldError,
	FieldLabel,
} from '@celados/glaze/field'
import {
	IconArrowRight,
	IconCheck,
	IconCreditCard,
	IconLock,
} from '@celados/glaze/icons'
import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { colors, font, shape, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { Button } from '@ui-sdk/solid/button'
import { createSignal, onSettled } from 'solid-js'

import { submitWhenValid, ui, wait } from './shared'

const countries = [
	{ value: 'pt', label: 'Portugal' },
	{ value: 'jp', label: 'Japan' },
	{ value: 'us', label: 'United States' },
	{ value: 'ca', label: 'Canada' },
	{ value: 'de', label: 'Germany' },
]

const s = stylex.create({
	form: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: '100%',
		maxWidth: 460,
		padding: 20,
		borderRadius: shape.panel,
		backgroundColor: colors.background,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
	},
	head: {
		display: 'flex',
		alignItems: 'flex-end',
		justifyContent: 'space-between',
		gap: 12,
		paddingBottom: 12,
		borderBottomWidth: 1,
		borderBottomStyle: 'dashed',
		borderBottomColor: colors.border,
	},
	route: {
		display: 'flex',
		alignItems: 'center',
		gap: 6,
		margin: 0,
		fontSize: typography.fontSize6,
		fontVariationSettings: font.semibold,
	},
	meta: {
		margin: '2px 0 0',
		fontSize: typography.fontSize4,
		color: colors.mutedForeground,
	},
	total: {
		margin: 0,
		fontSize: typography.fontSize8,
		lineHeight: 1,
		letterSpacing: '-0.01em',
		whiteSpace: 'nowrap',
		fontVariantNumeric: 'tabular-nums',
	},
	row: {
		display: 'grid',
		gridTemplateColumns: '1fr 0.8fr 1.5fr',
		gap: 10,
	},
	pay: { width: '100%' },
})

export default function Checkout() {
	const [card, setCard] = createSignal('')
	const [paid, setPaid] = createSignal(false)
	let reset: ReturnType<typeof setTimeout> | undefined
	onSettled(() => () => clearTimeout(reset))
	return (
		<form
			{...stylex.attrs(s.form)}
			onSubmit={(event) => event.preventDefault()}
		>
			<header {...stylex.attrs(s.head)}>
				<div>
					<p {...stylex.attrs(s.route)}>
						Lisbon <IconArrowRight size={14} aria-hidden="true" /> Tokyo
					</p>
					<p {...stylex.attrs(s.meta)}>2 travelers · Oct 9 – 23</p>
				</div>
				<p {...stylex.attrs(s.total)}>$1,284.60</p>
			</header>

			<Field name="cardholder">
				<div {...stylex.attrs(ui.head)}>
					<FieldLabel>Name on card</FieldLabel>
					<FieldError match="valueMissing" styles={ui.error}>
						Required
					</FieldError>
				</div>
				<FieldControl
					autocomplete="cc-name"
					placeholder="Maya Okafor"
					required
				/>
			</Field>

			<Field name="card">
				<div {...stylex.attrs(ui.head)}>
					<FieldLabel>Card number</FieldLabel>
					<FieldError match="valueMissing" styles={ui.error}>
						Required
					</FieldError>
					<FieldError match="patternMismatch" styles={ui.error}>
						Needs 16 digits
					</FieldError>
				</div>
				<FieldControl
					icon={IconCreditCard}
					value={card()}
					onInput={(event) => {
						const input = event.currentTarget
						const digits = input.value.replace(/\D/g, '')
						const next =
							digits.length > 16
								? card()
								: digits.replace(/(\d{4})(?=\d)/g, '$1 ')
						setCard(next)
						input.value = next
					}}
					inputmode="numeric"
					autocomplete="cc-number"
					placeholder="1234 1234 1234 1234"
					pattern="\d{4} \d{4} \d{4} \d{4}"
					required
					styles={ui.mono}
				/>
			</Field>

			<div {...stylex.attrs(s.row)}>
				<Field name="expiry">
					<div {...stylex.attrs(ui.head)}>
						<FieldLabel>Expires</FieldLabel>
						<FieldError styles={ui.error}>Invalid</FieldError>
					</div>
					<FieldControl
						autocomplete="cc-exp"
						placeholder="MM / YY"
						pattern="(0[1-9]|1[0-2]) ?/ ?\d{2}"
						maxlength={7}
						required
						styles={ui.mono}
					/>
				</Field>
				<Field name="cvc">
					<div {...stylex.attrs(ui.head)}>
						<FieldLabel>CVC</FieldLabel>
						<FieldError styles={ui.error}>Invalid</FieldError>
					</div>
					<FieldControl
						autocomplete="cc-csc"
						inputmode="numeric"
						placeholder="123"
						pattern="\d{3,4}"
						maxlength={4}
						required
						styles={ui.mono}
					/>
				</Field>
				<Field name="country">
					<div {...stylex.attrs(ui.head)}>
						<FieldLabel>Billing country</FieldLabel>
						<FieldError match="valueMissing" styles={ui.error}>
							Required
						</FieldError>
					</div>
					<Select items={countries} required placeholder="Choose">
						<SelectTrigger />
						<SelectContent />
					</Select>
				</Field>
			</div>

			<Checkbox
				name="save-card"
				defaultChecked
				label="Save card for future bookings"
			/>

			<Button
				type="submit"
				{...button({ leadingIcon: true }, s.pay)}
				data-done={paid() ? '' : undefined}
				pendingAnnouncement="Processing payment"
				onClick={(event) =>
					submitWhenValid(event, async () => {
						await wait(1200)
						setPaid(true)
						reset = setTimeout(() => setPaid(false), 2400)
					})
				}
			>
				{paid() ? (
					<>
						<IconCheck aria-hidden="true" {...buttonStyle().icon()} /> Payment
						approved
					</>
				) : (
					<>
						<IconLock aria-hidden="true" {...buttonStyle().icon()} /> Pay now
					</>
				)}
			</Button>
		</form>
	)
}
