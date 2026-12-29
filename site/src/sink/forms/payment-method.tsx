import type { IconUser } from '@celados/glaze/icons'

import { Field, FieldError, FieldLabel } from '@celados/glaze/field'
import {
	IconBuilding,
	IconCheck,
	IconCreditCard,
	IconWallet,
} from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { radioStyle } from '@celados/glaze/stylex/radio'
import {
	brand,
	colors,
	font,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { Button } from '@ui-sdk/solid/button'
import { Radio, RadioGroup, RadioIndicator } from '@ui-sdk/solid/radio'
import { createSignal, For } from 'solid-js'

import { submitWhenValid, wait } from './shared'

const methods: {
	value: string
	label: string
	detail: string
	icon: typeof IconUser
}[] = [
	{
		value: 'card',
		label: 'Card ending 4417',
		detail: 'Exp 08/28',
		icon: IconCreditCard,
	},
	{
		value: 'credit',
		label: 'Travel credit',
		detail: '$120 left',
		icon: IconWallet,
	},
	{
		value: 'bank',
		label: 'Bank transfer',
		detail: '2–3 days',
		icon: IconBuilding,
	},
]

const canHover = '@media (hover: hover) and (pointer: fine)'

const s = stylex.create({
	form: { width: '100%', maxWidth: 262 },
	list: {
		display: 'flex',
		flexDirection: 'column',
		marginTop: 4,
		borderRadius: shape.container,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
		overflow: 'hidden',
	},
	row: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		minHeight: 34,
		paddingInline: 12,
		fontSize: typography.fontSize4,
		color: colors.mutedForeground,
		cursor: 'pointer',
		backgroundColor: {
			default: null,
			':hover': { default: null, [canHover]: colors.hover },
			':has([data-checked])': colors.muted,
		},
		borderTopWidth: { default: 1, ':first-child': 0 },
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	icon: {
		color: { default: null, ':is(:has([data-checked]) *)': brand.accent },
	},
	label: {
		flex: 1,
		minWidth: 0,
		color: colors.cardForeground,
		fontVariationSettings: font.semibold,
	},
	foot: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'flex-end',
		gap: 8,
		marginTop: 8,
	},
	error: { flex: 1, marginTop: 0 },
})

/** A required radio group: Continue with nothing chosen flags the field. */
export default function PaymentMethod() {
	const [done, setDone] = createSignal(false)
	const r = radioStyle()
	return (
		<form
			{...stylex.props(s.form)}
			onSubmit={(event) => event.preventDefault()}
		>
			<Field name="method">
				<FieldLabel>Pay with</FieldLabel>
				<RadioGroup
					required
					onValueChange={() => setDone(false)}
					{...stylex.props(s.list)}
				>
					<For each={methods}>
						{(method) => {
							const Icon = dynamic(() => method.icon)
							return (
								<label {...stylex.props(s.row)}>
									<Icon
										size={14}
										aria-hidden="true"
										{...stylex.props(s.icon)}
									/>
									<span {...stylex.props(s.label)}>{method.label}</span>
									<span>{method.detail}</span>
									<Radio value={method.value} {...r.radio()}>
										<RadioIndicator {...r.indicator()} />
									</Radio>
								</label>
							)
						}}
					</For>
				</RadioGroup>
				<div {...stylex.props(s.foot)}>
					<FieldError match="valueMissing" styles={s.error}>
						Choose how to pay
					</FieldError>
					<Button
						type="submit"
						{...button({ size: 'compact' })}
						onClick={(event) =>
							submitWhenValid(event, async () => {
								await wait(900)
								setDone(true)
							})
						}
					>
						{done() ? (
							<>
								<IconCheck aria-hidden="true" {...buttonStyle().icon()} />{' '}
								Confirmed
							</>
						) : (
							'Continue'
						)}
					</Button>
				</div>
			</Field>
		</form>
	)
}
