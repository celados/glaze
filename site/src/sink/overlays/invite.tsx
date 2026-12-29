// Ported from vercel-labs/ui apps/docs/app/sink/tiles/overlays.tsx §2 `Invite`
// (@ui-sdk/solid@0.1.0-beta.24, Apache-2.0): a dialog whose send button holds it
// open while the invite goes out.
import {
	Dialog,
	DialogBackdrop,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
	DialogTrigger,
} from '@celados/glaze/dialog'
import {
	Field,
	FieldControl,
	FieldError,
	FieldLabel,
} from '@celados/glaze/field'
import { IconPlus } from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { colors, font, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { Avatar, wait } from './shared'

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		textAlign: 'center',
	},
	avatars: { display: 'flex', marginBottom: 14 },
	// The paper ground is `muted`: the discs stand on the card color, ringed by the ground.
	disc: {
		backgroundColor: colors.card,
		boxShadow: `0 0 0 3px ${colors.muted}`,
	},
	overlap: { marginInlineStart: -8 },
	more: { color: colors.mutedForeground },
	name: {
		margin: 0,
		fontFamily: font.sans,
		fontSize: typography.fontSize8,
		lineHeight: 1.1,
		letterSpacing: typography.letterSpacing8,
		color: colors.cardForeground,
	},
	meta: {
		marginBlock: '4px 16px',
		marginInline: 0,
		fontSize: typography.fontSize4,
		color: colors.mutedForeground,
	},
	actions: { display: 'flex', justifyContent: 'flex-end', gap: 8 },
})

const emailPattern = /^\S+@\S+\.\S+$/

export default function Invite() {
	const [email, setEmail] = createSignal('')
	const [error, setError] = createSignal('')
	const [sent, setSent] = createSignal<string[]>([])

	// An invalid address stops the press before the action starts (UI SDK runs
	// the app's handler first and skips its own on `preventDefault()`), so the
	// dialog stays open without a rejected action.
	function check(event: MouseEvent) {
		if (emailPattern.test(email())) return
		setError('Enter a work email address.')
		event.preventDefault()
	}

	return (
		<div {...stylex.props(s.root)}>
			<div {...stylex.props(s.avatars)}>
				<Avatar initials="JB" size="lg" styles={s.disc} />
				<Avatar initials="AO" size="lg" styles={[s.disc, s.overlap]} />
				<Avatar initials="SR" size="lg" styles={[s.disc, s.overlap]} />
				<Avatar
					initials={`+${4 + sent().length}`}
					size="lg"
					styles={[s.disc, s.overlap, s.more]}
				/>
			</div>
			<p {...stylex.props(s.name)}>Helix team</p>
			<p {...stylex.props(s.meta)}>
				{sent().length
					? `Invite sent to ${sent().at(-1)}`
					: '7 members · 2 admins'}
			</p>
			<Dialog
				onOpenChange={(open, details) => {
					if (open) {
						setEmail('')
						setError('')
					} else if (details.reason === 'action') {
						const to = email()
						setSent((list) => [...list, to])
					}
				}}
			>
				<DialogTrigger
					render={(props) => (
						<button {...props} {...button({ leadingIcon: true })}>
							<IconPlus aria-hidden="true" {...buttonStyle().icon()} />
							Invite people
						</button>
					)}
				/>
				<DialogBackdrop />
				<DialogContent>
					<DialogTitle>Invite to Helix</DialogTitle>
					<DialogDescription>
						They can deploy every Helix project.
					</DialogDescription>
					<Field invalid={error() ? true : undefined}>
						<FieldLabel>Work email</FieldLabel>
						<FieldControl
							type="email"
							placeholder="name@helix.dev"
							value={email()}
							onInput={(event) => {
								setEmail(event.currentTarget.value)
								setError('')
							}}
						/>
						<FieldError match={!!error()}>{error()}</FieldError>
					</Field>
					<div {...stylex.props(s.actions)}>
						<DialogClose
							render={(props) => (
								<button {...props} {...button({ variant: 'secondary' })}>
									Not now
								</button>
							)}
						/>
						<DialogClose
							onClick={check}
							action={() => wait(900)}
							render={(props, state) => (
								<button {...props} {...button({ busyContent: true })}>
									{state.pending ? 'Sending…' : 'Send invite'}
								</button>
							)}
						/>
					</div>
				</DialogContent>
			</Dialog>
		</div>
	)
}
