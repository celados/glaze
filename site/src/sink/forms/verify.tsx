import { IconCircleCheck } from '@celados/glaze/icons'
import { OTPInput } from '@celados/glaze/otp-input'
import { button } from '@celados/glaze/stylex/button'
import { brand, colors, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { Button } from '@ui-sdk/solid/button'
import { createSignal, Match, onSettled, Switch } from 'solid-js'

import { Busy, wait } from './shared'

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 14,
	},
	lead: {
		margin: 0,
		fontSize: typography.fontSize4,
		color: colors.mutedForeground,
	},
	foot: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
		width: '100%',
		maxWidth: 260,
	},
	status: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 6,
		margin: 0,
		fontSize: typography.fontSize4,
		color: {
			default: colors.mutedForeground,
			':is([data-state=ok])': brand.accent,
		},
	},
})

type Status = 'idle' | 'checking' | 'ok'

/** A full code checks itself; typing again starts over. */
export default function Verify() {
	const [status, setStatus] = createSignal<Status>('idle')
	let timer: ReturnType<typeof setTimeout> | undefined
	onSettled(() => () => clearTimeout(timer))
	return (
		<div {...stylex.attrs(s.root)}>
			<p {...stylex.attrs(s.lead)}>Code sent to +1 415 ••• 0192</p>
			<OTPInput
				maxLength={6}
				groups={[3, 3]}
				aria-label="Verification code"
				onValueChange={() => setStatus('idle')}
				onValueCommit={() => {
					setStatus('checking')
					clearTimeout(timer)
					timer = setTimeout(
						() =>
							setStatus((current) => (current === 'checking' ? 'ok' : current)),
						900,
					)
				}}
			/>
			<div {...stylex.attrs(s.foot)}>
				<p {...stylex.attrs(s.status)} role="status" data-state={status()}>
					<Switch fallback="Didn’t get it?">
						<Match when={status() === 'checking'}>
							<Busy /> Checking
						</Match>
						<Match when={status() === 'ok'}>
							<IconCircleCheck size={14} aria-hidden="true" /> Verified
						</Match>
					</Switch>
				</p>
				<Button {...button({ variant: 'ghost' })} onClick={() => wait(900)}>
					Resend code
				</Button>
			</div>
		</div>
	)
}
