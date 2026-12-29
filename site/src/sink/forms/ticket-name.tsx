import {
	Field,
	FieldControl,
	FieldDescription,
	FieldError,
	FieldLabel,
} from '@celados/glaze/field'
import { IconCheck } from '@celados/glaze/icons'
import { button } from '@celados/glaze/stylex/button'
import { brand, colors, shape, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, Show } from 'solid-js'

import { ui } from './shared'

const s = stylex.create({
	// The ticket: a card torn along a perforation above its actions.
	form: {
		display: 'flex',
		flexDirection: 'column',
		gap: 14,
		width: '100%',
		maxWidth: 272,
		padding: 16,
		borderRadius: shape.panel,
		backgroundColor: colors.background,
		boxShadow: `inset 0 0 0 1px ${colors.border}, 0 1px 2px rgb(0 0 0 / 0.04)`,
	},
	actions: {
		position: 'relative',
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		paddingTop: 14,
		borderTopWidth: 1,
		borderTopStyle: 'dashed',
		borderTopColor: colors.border,
	},
	notch: {
		position: 'absolute',
		top: -7,
		width: 14,
		height: 14,
		borderRadius: shape.round,
		backgroundColor: colors.card,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
	},
	notchStart: { insetInlineStart: -23, clipPath: 'inset(0 0 0 50%)' },
	notchEnd: { insetInlineEnd: -23, clipPath: 'inset(0 50% 0 0)' },
	status: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 4,
		flex: 1,
		fontSize: typography.fontSize4,
		color: brand.accent,
	},
})

/** A native form: Save checks the pattern, Reset brings back the saved name. */
export default function TicketName() {
	const [status, setStatus] = createSignal('')
	return (
		<form
			{...stylex.attrs(s.form)}
			onSubmit={(event) => {
				event.preventDefault()
				setStatus('Saved')
			}}
			onReset={() => setStatus('')}
		>
			<Field name="ticket-name">
				<div {...stylex.attrs(ui.head)}>
					<FieldLabel>Name on ticket</FieldLabel>
					<FieldError match="valueMissing" styles={ui.error}>
						Required
					</FieldError>
					<FieldError match="patternMismatch" styles={ui.error}>
						Letters only
					</FieldError>
				</div>
				<FieldControl
					defaultValue="AMARA J NWOSU"
					pattern="[A-Za-z ]+"
					autocomplete="name"
					spellcheck={false}
					required
					onInput={() => setStatus('')}
				/>
				<FieldDescription>
					Exactly as printed in your passport.
				</FieldDescription>
			</Field>
			<div {...stylex.attrs(s.actions)}>
				<i {...stylex.attrs(s.notch, s.notchStart)} aria-hidden="true" />
				<i {...stylex.attrs(s.notch, s.notchEnd)} aria-hidden="true" />
				<span {...stylex.attrs(s.status)} role="status">
					<Show when={status()}>
						<IconCheck size={14} aria-hidden="true" />
					</Show>
					{status()}
				</span>
				<button type="reset" {...button({ variant: 'ghost' })}>
					Reset
				</button>
				<button type="submit" {...button()}>
					Save
				</button>
			</div>
		</form>
	)
}
