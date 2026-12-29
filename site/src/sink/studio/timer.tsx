import {
	IconPause,
	IconPlay,
	IconRotateCcw,
	IconTimer,
} from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import {
	brand,
	colors,
	font,
	motion,
	shadows,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Repeat, Show } from 'solid-js'

import {
	BREW,
	createTimerController,
	TIMER_CELLS,
	TimerParts,
} from './timer-plan'

const GHOST = '88:88'.split('')

const pad = (n: number) => String(n).padStart(2, '0')
const readoutOf = (left: number) =>
	`${pad(Math.floor(left / 60))}:${pad(left % 60)}`.split('')

const s = stylex.create({
	timer: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: '100%',
		maxWidth: 262,
	},
	face: {
		paddingBlock: '12px 14px',
		paddingInline: 14,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: shadows.shadow4,
	},
	top: {
		display: 'flex',
		alignItems: 'center',
		gap: 6,
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	topIcon: { color: brand.accent },
	state: {
		marginInlineStart: 'auto',
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		color: colors.mutedForeground,
	},
	stateDone: { color: brand.accent },
	readout: {
		position: 'relative',
		marginBlock: '10px 12px',
		marginInline: 0,
		fontFamily: font.mono,
		fontSize: 54,
		lineHeight: 1,
		fontVariantNumeric: 'tabular-nums',
		color: brand.accent,
		textShadow: `0 0 18px color-mix(in oklab, ${brand.accent} 45%, transparent)`,
	},
	digits: { display: 'flex' },
	idle: { opacity: 0.82 },
	ghost: {
		position: 'absolute',
		inset: 0,
		color: `color-mix(in oklab, ${colors.cardForeground} 5%, transparent)`,
		textShadow: 'none',
	},
	char: { width: '0.64em', textAlign: 'center' },
	colon: { width: '0.36em' },
	bar: {
		display: 'grid',
		gridTemplateColumns: 'repeat(24, 1fr)',
		gap: 3,
	},
	cell: {
		height: 6,
		borderRadius: 1,
		backgroundColor: colors.muted,
		transitionProperty: 'background-color',
		transitionDuration: motion.slowDuration,
	},
	lit: { backgroundColor: brand.accent },
	remote: { display: 'flex', gap: 8 },
	go: { flex: 1 },
})

/** A controller drives the timer from buttons outside it: start, pause, reset. */
export default function BrewTimer() {
	const controller = createTimerController()
	const [running, setRunning] = createSignal(false)
	return (
		<div {...stylex.props(s.timer)}>
			<TimerParts.Root
				controller={controller}
				duration={BREW}
				onRunningChange={(next) => setRunning(next)}
				aria-label="French press timer"
				{...stylex.props(s.face)}
			>
				{(state) => (
					<>
						<div {...stylex.props(s.top)}>
							<IconTimer
								size={16}
								aria-hidden="true"
								{...stylex.props(s.topIcon)}
							/>
							<span>French press</span>
							<span
								{...stylex.props(s.state, state.left === 0 && s.stateDone)}
								data-done={state.left === 0 || undefined}
							>
								{state.left === 0
									? 'Ready to pour'
									: running()
										? 'Steeping'
										: state.left === BREW
											? '4 min steep'
											: 'Paused'}
							</span>
						</div>
						<p
							{...stylex.props(s.readout)}
							data-done={state.left === 0 || undefined}
						>
							<span
								{...stylex.props(s.digits, s.ghost)}
								aria-hidden="true"
								data-ghost
							>
								<For each={GHOST} keyed={false}>
									{(char) => (
										<span {...stylex.props(s.char, char() === ':' && s.colon)}>
											{char()}
										</span>
									)}
								</For>
							</span>
							<span
								{...stylex.props(
									s.digits,
									!running() && state.left !== 0 && s.idle,
								)}
							>
								<For each={readoutOf(state.left)} keyed={false}>
									{(char) => (
										<span {...stylex.props(s.char, char() === ':' && s.colon)}>
											{char()}
										</span>
									)}
								</For>
							</span>
						</p>
						<div {...stylex.props(s.bar)} aria-hidden="true">
							<Repeat count={TIMER_CELLS}>
								{(index) => (
									<i
										{...stylex.props(
											s.cell,
											index <
												Math.round(
													((BREW - state.left) / BREW) * TIMER_CELLS,
												) && s.lit,
										)}
									/>
								)}
							</Repeat>
						</div>
					</>
				)}
			</TimerParts.Root>
			<div {...stylex.props(s.remote)} role="group" aria-label="Timer controls">
				<button
					type="button"
					{...button({ variant: 'primary', leadingIcon: true }, s.go)}
					onClick={() => (running() ? controller.pause() : controller.start())}
				>
					<Show
						when={running()}
						fallback={<IconPlay aria-hidden="true" {...buttonStyle().icon()} />}
					>
						<IconPause aria-hidden="true" {...buttonStyle().icon()} />
					</Show>
					{running() ? 'Pause' : 'Start'}
				</button>
				<button
					type="button"
					{...button({ variant: 'secondary', leadingIcon: true })}
					onClick={() => controller.reset()}
				>
					<IconRotateCcw aria-hidden="true" {...buttonStyle().icon()} />
					Reset
				</button>
			</div>
		</div>
	)
}
