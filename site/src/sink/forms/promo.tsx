import {
	Field,
	FieldControl,
	FieldError,
	FieldLabel,
} from '@celados/glaze/field'
import { IconBanknote, IconCircleCheck, IconX } from '@celados/glaze/icons'
import { button } from '@celados/glaze/stylex/button'
import { brand, colors, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { Button } from '@ui-sdk/solid/button'
import { createSignal, Show } from 'solid-js'

import { submitWhenValid, ui, wait } from './shared'

const s = stylex.create({
	form: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: '100%',
		maxWidth: 262,
	},
	row: { display: 'flex', alignItems: 'flex-start', gap: 8 },
	control: { flex: 1, minWidth: 0 },
	apply: { minWidth: 72 },
	result: {
		display: 'flex',
		alignItems: 'center',
		gap: 6,
		margin: 0,
		fontSize: typography.fontSize4,
		color: {
			default: colors.mutedForeground,
			':is([data-applied])': brand.accent,
		},
	},
})

/** The field shows the server's reason for a bad code, the same way it shows its own. */
export default function Promo() {
	const [code, setCode] = createSignal('SPRING10')
	const [error, setError] = createSignal<string | null>(null)
	const [applied, setApplied] = createSignal(false)
	const change = (value: string) => {
		setCode(value.toUpperCase())
		setError(null)
		setApplied(false)
	}
	return (
		<form
			{...stylex.attrs(s.form)}
			onSubmit={(event) => event.preventDefault()}
		>
			<Field name="promo" invalid={error() ? true : undefined}>
				<div {...stylex.attrs(ui.head)}>
					<FieldLabel>Promo code</FieldLabel>
					<FieldError match="valueMissing" styles={ui.error}>
						Enter a code
					</FieldError>
					<Show when={error()}>
						{(message) => (
							<FieldError match styles={ui.error}>
								{message()}
							</FieldError>
						)}
					</Show>
				</div>
				<div {...stylex.attrs(s.row)}>
					<FieldControl
						icon={IconBanknote}
						value={code()}
						onInput={(event) => change(event.currentTarget.value)}
						action={
							code()
								? {
										label: 'Clear code',
										icon: IconX,
										onClick: () => change(''),
									}
								: undefined
						}
						autocomplete="off"
						spellcheck={false}
						placeholder="CODE"
						required
						styles={[ui.mono, s.control]}
					/>
					<Button
						type="submit"
						{...button({}, s.apply)}
						pendingAnnouncement="Checking code"
						onClick={(event) =>
							submitWhenValid(event, async () => {
								await wait(900)
								if (code() === 'WANDER15') setApplied(true)
								else
									setError(
										code() === 'SPRING10'
											? 'Expired Apr 30'
											: 'Not a valid code',
									)
							})
						}
					>
						Apply
					</Button>
				</div>
			</Field>
			<p {...stylex.attrs(s.result)} data-applied={applied() ? '' : undefined}>
				<Show
					when={applied()}
					fallback={
						<>
							Try <span {...stylex.attrs(ui.mono)}>WANDER15</span>
						</>
					}
				>
					<IconCircleCheck size={16} aria-hidden="true" /> 15% off · −$63.30
				</Show>
			</p>
		</form>
	)
}
