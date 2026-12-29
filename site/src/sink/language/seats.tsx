import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For, Show } from 'solid-js'

import {
	FIRST_ROW,
	Seat,
	SEAT_LETTERS,
	SEAT_ROWS,
	SeatCabin,
	SeatRoot,
	seatKind,
	seatName,
} from './seat-plan'
import { Hint, Kbd } from './shared'

const ROWS = Array.from({ length: SEAT_ROWS }, (_, row) => row)
const canHover = '@media (hover: hover) and (pointer: fine)'
const taken = ':is([data-taken])'
const mine = ':is([data-mine])'

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		width: '100%',
		maxWidth: 250,
	},
	head: {
		display: 'flex',
		alignItems: 'baseline',
		justifyContent: 'space-between',
		gap: 12,
		paddingBottom: 4,
	},
	flight: {
		margin: 0,
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
	},
	route: {
		margin: 0,
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
	},
	grid: {
		display: 'grid',
		gridTemplateColumns: '22px repeat(6, minmax(0, 1fr))',
		columnGap: 5,
		alignItems: 'center',
	},
	aisle: { marginInlineStart: 12 },
	label: {
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		color: colors.mutedForeground,
		textAlign: 'center',
	},
	cabin: { display: 'flex', flexDirection: 'column', gap: 4 },
	seat: {
		height: 22,
		padding: 0,
		borderWidth: 0,
		borderStartStartRadius: shape.button,
		borderStartEndRadius: shape.button,
		borderEndStartRadius: shape.mark,
		borderEndEndRadius: shape.mark,
		backgroundColor: {
			default: colors.muted,
			':hover': {
				default: null,
				[canHover]: `color-mix(in oklch, ${colors.muted} 70%, ${colors.cardForeground})`,
			},
			[taken]: 'transparent',
			[mine]: brand.accent,
		},
		boxShadow: { default: null, [taken]: `inset 0 0 0 1px ${colors.border}` },
		cursor: { default: 'pointer', [taken]: 'default' },
		transform: { default: null, ':active': 'scale(0.94)' },
		transitionProperty: 'background-color, transform',
		transitionDuration: motion.moderateDuration,
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineColor: colors.cardForeground,
		outlineOffset: 2,
	},
	foot: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 8,
		marginTop: 2,
		paddingTop: 10,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	pick: {
		margin: 0,
		fontSize: typography.fontSize5,
		color: colors.mutedForeground,
	},
	pickSeat: {
		marginInlineEnd: 4,
		fontSize: 30,
		lineHeight: 1,
		fontVariationSettings: font.normal,
		color: colors.cardForeground,
	},
})

/** A keyboard grid: arrows skip the taken seats, Enter takes one. */
export default function Seats() {
	return (
		<SeatRoot {...stylex.props(s.root)}>
			{(state) => (
				<>
					<div {...stylex.props(s.head)}>
						<p {...stylex.props(s.flight)}>AY 131</p>
						<p {...stylex.props(s.route)}>Helsinki → Singapore</p>
					</div>
					<div aria-hidden="true" {...stylex.props(s.grid)}>
						<span />
						<For each={SEAT_LETTERS}>
							{(letter, col) => (
								<span {...stylex.props(s.label, col() === 3 && s.aisle)}>
									{letter}
								</span>
							)}
						</For>
					</div>
					<SeatCabin aria-label="Cabin seats" {...stylex.props(s.cabin)}>
						<For each={ROWS}>
							{(row) => (
								<div role="row" {...stylex.props(s.grid)}>
									<span aria-hidden="true" {...stylex.props(s.label)}>
										{row + FIRST_ROW}
									</span>
									<For each={SEAT_LETTERS}>
										{(_, col) => (
											<Seat
												id={`lg-seat-${row}-${col()}`}
												row={row}
												col={col()}
												{...stylex.props(s.seat, col() === 3 && s.aisle)}
											/>
										)}
									</For>
								</div>
							)}
						</For>
					</SeatCabin>
					<div {...stylex.props(s.foot)}>
						<p {...stylex.props(s.pick)}>
							<Show when={state.seat} fallback="Choose a seat">
								{(seat) => (
									<>
										<strong {...stylex.props(s.pickSeat)}>
											{seatName(seat().row, seat().col)}
										</strong>{' '}
										{seatKind(seat().col)}
									</>
								)}
							</Show>
						</p>
						<Hint>
							<Kbd>←</Kbd>
							<Kbd>→</Kbd>
							<Kbd>↑</Kbd>
							<Kbd>↓</Kbd> then <Kbd>Enter</Kbd>
						</Hint>
					</div>
				</>
			)}
		</SeatRoot>
	)
}
