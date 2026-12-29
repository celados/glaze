import {
	IconMusic,
	IconPhone,
	IconPhoneOff,
	IconTimer,
} from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import { button } from '@celados/glaze/stylex/button'
import { colors } from '@celados/glaze/tokens.stylex'
import { danger } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal, For } from 'solid-js'

import {
	DynamicIsland,
	DynamicIslandView,
} from '~/patterns/blocks/dynamic-island'
import { attachIslandEqualizer } from '~/patterns/blocks/dynamic-island/motion'
import { NumberTicker } from '~/patterns/effects/text-motion'

const green = 'oklch(70% .18 155)'

const s = stylex.create({
	column: {
		display: 'flex',
		width: '100%',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 16,
	},
	zone: {
		display: 'flex',
		height: 128,
		width: '100%',
		alignItems: 'flex-start',
		justifyContent: 'center',
		paddingTop: 8,
	},
	dot: { height: 6, width: 6, borderRadius: 9999, backgroundColor: green },
	call: { gap: 16 },
	row: { gap: 12 },
	stack: { display: 'flex', flexDirection: 'column' },
	caption: {
		fontSize: 10,
		lineHeight: '15px',
		textTransform: 'uppercase',
		letterSpacing: '.05em',
		opacity: 0.6,
	},
	caller: { fontSize: 14, lineHeight: '20px', fontWeight: 600 },
	actions: { display: 'flex', alignItems: 'center', gap: 8 },
	round: {
		display: 'flex',
		height: 32,
		width: 32,
		alignItems: 'center',
		justifyContent: 'center',
		borderWidth: 0,
		borderRadius: 9999,
		color: 'white',
		cursor: 'pointer',
	},
	decline: { backgroundColor: danger.primary },
	accept: { backgroundColor: green },
	icon: { height: 14, width: 14 },
	timerIcon: { height: 16, width: 16, color: 'oklch(78% .18 75)' },
	ticker: { fontSize: 14, lineHeight: '20px', fontWeight: 600 },
	art: {
		display: 'flex',
		height: 28,
		width: 28,
		alignItems: 'center',
		justifyContent: 'center',
		borderRadius: 8,
		backgroundColor: `color-mix(in oklch, ${colors.background} 15%, transparent)`,
	},
	song: { fontSize: 12, fontWeight: 600, lineHeight: 1.25 },
	artist: { fontSize: 10, lineHeight: '15px', opacity: 0.6 },
	equalizer: { display: 'flex', height: 16, alignItems: 'flex-end', gap: 2 },
	bar: {
		height: '100%',
		width: 2,
		transformOrigin: 'bottom',
		borderRadius: 9999,
		backgroundColor: green,
		transform: 'scaleY(.6)',
	},
	controls: {
		display: 'flex',
		flexWrap: 'wrap',
		justifyContent: 'center',
		gap: 8,
	},
})

function Equalizer() {
	return (
		<span
			ref={motion(attachIslandEqualizer)}
			aria-hidden="true"
			{...stylex.attrs(s.equalizer)}
		>
			<For each={[0, 0.18, 0.09, 0.27]}>
				{(delay) => <span data-eq-delay={delay} {...stylex.attrs(s.bar)} />}
			</For>
		</span>
	)
}

const clock = (seconds: number) =>
	`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

export default function DynamicIslandBasic() {
	const [view, setView] = createSignal<'call' | 'timer' | 'music' | null>(null)
	const [seconds, setSeconds] = createSignal(154)
	// The timer counts down only while its view is open.
	createEffect(view, (value) => {
		if (value !== 'timer') return
		const id = setInterval(() => setSeconds((n) => Math.max(0, n - 1)), 1000)
		return () => clearInterval(id)
	})
	const control = button({ size: 'compact', variant: 'secondary' })
	return (
		<div {...stylex.attrs(s.column)}>
			<div {...stylex.attrs(s.zone)}>
				<DynamicIsland
					view={view()}
					compact={
						<>
							<span {...stylex.attrs(s.dot)} />
							<span>9:41</span>
						</>
					}
				>
					<DynamicIslandView id="call" styles={s.call}>
						<div {...stylex.attrs(s.stack)}>
							<span {...stylex.attrs(s.caption)}>Incoming call</span>
							<span {...stylex.attrs(s.caller)}>Ada Lovelace</span>
						</div>
						<div {...stylex.attrs(s.actions)}>
							<button
								type="button"
								aria-label="Decline"
								onClick={() => setView(null)}
								{...stylex.attrs(s.round, s.decline)}
							>
								<IconPhoneOff {...stylex.attrs(s.icon)} />
							</button>
							<button
								type="button"
								aria-label="Accept"
								onClick={() => setView(null)}
								{...stylex.attrs(s.round, s.accept)}
							>
								<IconPhone {...stylex.attrs(s.icon)} />
							</button>
						</div>
					</DynamicIslandView>
					<DynamicIslandView id="timer" styles={s.row}>
						<IconTimer {...stylex.attrs(s.timerIcon)} />
						<span {...stylex.attrs(s.caption)}>Timer</span>
						<NumberTicker
							value={seconds()}
							format={clock}
							startOnView={false}
							duration={0.5}
							class={stylex.attrs(s.ticker).class}
						/>
					</DynamicIslandView>
					<DynamicIslandView id="music" styles={s.row}>
						<span {...stylex.attrs(s.art)}>
							<IconMusic {...stylex.attrs(s.icon)} />
						</span>
						<div {...stylex.attrs(s.stack)}>
							<span {...stylex.attrs(s.song)}>Midnight City</span>
							<span {...stylex.attrs(s.artist)}>M83</span>
						</div>
						<Equalizer />
					</DynamicIslandView>
				</DynamicIsland>
			</div>
			<div {...stylex.attrs(s.controls)}>
				<button type="button" onClick={() => setView('call')} {...control}>
					Call
				</button>
				<button
					type="button"
					onClick={() => {
						setSeconds(154)
						setView('timer')
					}}
					{...control}
				>
					Timer
				</button>
				<button type="button" onClick={() => setView('music')} {...control}>
					Music
				</button>
				<button
					type="button"
					onClick={() => setView(null)}
					{...button({ size: 'compact', variant: 'ghost' })}
				>
					Dismiss
				</button>
			</div>
		</div>
	)
}
