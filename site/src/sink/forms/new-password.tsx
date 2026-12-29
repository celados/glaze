import { Field, FieldLabel } from '@celados/glaze/field'
import { IconCheck } from '@celados/glaze/icons'
import {
	PasswordInput,
	PasswordInputControl,
	PasswordInputToggle,
} from '@celados/glaze/password-input'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show } from 'solid-js'

import { ui } from './shared'

const passwordRules = [
	{ label: '8+ characters', test: (value: string) => value.length >= 8 },
	{ label: 'A number', test: (value: string) => /\d/.test(value) },
	{ label: 'A symbol', test: (value: string) => /[^\w\s]/.test(value) },
]
const strengthWords = ['Too short', 'Weak', 'Fair', 'Good', 'Strong']
const bars = [1, 2, 3, 4]

const s = stylex.create({
	root: { width: '100%', maxWidth: 262 },
	word: {
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	meter: {
		display: 'grid',
		gridTemplateColumns: 'repeat(4, 1fr)',
		gap: 4,
		marginTop: 6,
	},
	bar: {
		height: 4,
		borderRadius: shape.round,
		backgroundColor: {
			default: colors.borderStrong,
			':is([data-on])': brand.accent,
		},
		transitionProperty: 'background-color',
		transitionDuration: motion.moderateDuration,
	},
	rules: {
		display: 'flex',
		flexDirection: 'column',
		gap: 4,
		margin: '8px 0 0',
		padding: 0,
		listStyle: 'none',
	},
	rule: {
		display: 'flex',
		alignItems: 'center',
		gap: 6,
		fontSize: typography.fontSize4,
		color: {
			default: colors.mutedForeground,
			':is([data-met])': colors.cardForeground,
		},
	},
	tick: { color: brand.accent },
	dot: {
		width: 16,
		display: 'grid',
		placeItems: 'center',
		'::before': {
			content: '""',
			width: 5,
			height: 5,
			borderRadius: shape.round,
			backgroundColor: colors.mutedForeground,
			opacity: 0.5,
		},
	},
	sr: {
		position: 'absolute',
		width: 1,
		height: 1,
		overflow: 'hidden',
		clipPath: 'inset(50%)',
		whiteSpace: 'nowrap',
	},
})

export default function NewPassword() {
	const [password, setPassword] = createSignal('lagos2026')
	const score = () => {
		const value = password()
		if (!value) return 0
		const passed = passwordRules.filter((rule) => rule.test(value)).length
		return Math.min(4, passed + (value.length >= 12 ? 1 : 0))
	}
	return (
		<Field name="new-password" styles={s.root}>
			<div {...stylex.props(ui.head)}>
				<FieldLabel>New password</FieldLabel>
				<span {...stylex.props(s.word)} data-score={score()}>
					{strengthWords[score()]}
				</span>
			</div>
			<PasswordInput
				value={password()}
				onValueChange={setPassword}
				autoComplete="new-password"
			>
				<PasswordInputControl />
				<PasswordInputToggle aria-label="Show password" />
			</PasswordInput>
			<div {...stylex.props(s.meter)} aria-hidden="true">
				<For each={bars}>
					{(bar) => (
						<i
							{...stylex.props(s.bar)}
							data-on={score() >= bar ? '' : undefined}
						/>
					)}
				</For>
			</div>
			<ul {...stylex.props(s.rules)} aria-label="Password rules">
				<For each={passwordRules}>
					{(rule) => (
						<li
							{...stylex.props(s.rule)}
							data-met={rule.test(password()) ? '' : undefined}
						>
							<Show
								when={rule.test(password())}
								fallback={<span {...stylex.props(s.dot)} aria-hidden="true" />}
							>
								<IconCheck
									size={16}
									aria-hidden="true"
									{...stylex.props(s.tick)}
								/>
							</Show>
							<span {...stylex.props(s.sr)}>
								{rule.test(password()) ? 'Done: ' : 'To do: '}
							</span>
							{rule.label}
						</li>
					)}
				</For>
			</ul>
		</Field>
	)
}
