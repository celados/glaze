import { IconCheck } from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import {
	brand,
	colors,
	font,
	motion,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { Button } from '@ui-sdk/solid/button'
import { Toggle, ToggleGroup } from '@ui-sdk/solid/toggle'
import { createSignal, For } from 'solid-js'

import { wait } from './shared'

const seatRows = Array.from({ length: 14 }, (_, index) => index + 11)
const seatLetters = ['A', 'B', 'C', 'D', 'E', 'F']
const takenSeats = new Set(
	'11A 11B 12C 12D 13B 13F 14A 14B 15E 16F 17C 17D 17E 18A 18F 19B 19F 20A 20C 21D 21E 22A 22F 23B 23C 24D 24E'.split(
		' ',
	),
)
const legroomRows = new Set([11, 16])
const seatInfo = (id: string) => {
	const row = Number(id.slice(0, -1))
	const letter = id.slice(-1)
	const kind = 'AF'.includes(letter)
		? 'Window'
		: 'CD'.includes(letter)
			? 'Aisle'
			: 'Middle'
	const price = legroomRows.has(row) ? 46 : kind === 'Middle' ? 18 : 24
	return { kind, price, legroom: legroomRows.has(row) }
}
/** The grid row of a seat letter: three seats, the aisle, three seats. */
const lineOf = (line: number) => (line < 3 ? line + 1 : line + 2)
const seats = seatLetters.flatMap((letter, line) =>
	seatRows.map((row) => ({ id: `${row}${letter}`, row, line })),
)

const s = stylex.create({
	root: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 20,
		width: '100%',
	},
	plane: {
		flex: 'none',
		paddingBlock: 8,
		paddingInline: '26px 12px',
		borderRadius: '72px 18px 18px 72px',
		backgroundColor: colors.muted,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
	},
	seats: {
		display: 'grid',
		gridTemplateColumns: 'repeat(15, 16px)',
		gridTemplateRows: 'repeat(3, 16px) 14px repeat(3, 16px)',
		gap: 4,
	},
	mark: {
		alignSelf: 'center',
		fontFamily: font.mono,
		fontSize: typography.fontSize1,
		lineHeight: 1,
		textAlign: 'center',
		color: colors.mutedForeground,
	},
	seat: {
		width: 16,
		height: 16,
		padding: 0,
		borderWidth: 0,
		borderRadius: '5px 5px 4px 4px',
		cursor: { default: 'pointer', ':is([data-disabled])': 'not-allowed' },
		outline: 'none',
		outlineOffset: 2,
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		boxShadow: {
			default: `inset 0 0 0 1px color-mix(in oklab, ${colors.cardForeground} 24%, transparent)`,
			':is([data-legroom])': `inset 0 0 0 1px ${brand.accent}`,
			':is([data-pressed])': 'none',
			':is([data-disabled])': 'none',
		},
		backgroundColor: {
			default: colors.card,
			':is([data-pressed])': brand.accent,
			':is([data-disabled])': colors.border,
		},
		transitionProperty: 'background-color, box-shadow',
		transitionDuration: motion.fastDuration,
	},
	place: (column: number, row: number) => ({
		gridColumn: column,
		gridRow: row,
	}),
	panel: { display: 'flex', flexDirection: 'column', width: 130 },
	id: {
		margin: 0,
		fontSize: typography.fontSize9,
		lineHeight: 1,
		letterSpacing: '-0.01em',
	},
	kind: {
		margin: '6px 0 0',
		fontSize: typography.fontSize4,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
	price: {
		minHeight: 18,
		margin: '2px 0 12px',
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
	},
})

/** A single-select toggle group laid out like the cabin; arrows walk the seats. */
export default function SeatMap() {
	const [seat, setSeat] = createSignal<string[]>(['16C'])
	const [held, setHeld] = createSignal('')
	const chosen = () => seat()[0]
	const info = () => (chosen() ? seatInfo(chosen()!) : null)
	return (
		<div {...stylex.attrs(s.root)}>
			<div {...stylex.attrs(s.plane)}>
				<ToggleGroup
					aria-label="Seats, rows 11 to 24"
					value={seat()}
					onValueChange={(value) => {
						setSeat(value)
						setHeld('')
					}}
					{...stylex.attrs(s.seats)}
				>
					<For each={seatLetters}>
						{(letter, line) => (
							<span
								aria-hidden="true"
								{...stylex.attrs(s.mark, s.place(1, lineOf(line())))}
							>
								{letter}
							</span>
						)}
					</For>
					<For each={seatRows}>
						{(row) => (
							<span
								aria-hidden="true"
								{...stylex.attrs(s.mark, s.place(row - 9, 4))}
							>
								{row}
							</span>
						)}
					</For>
					<For each={seats}>
						{(place) => (
							<Toggle
								value={place.id}
								disabled={takenSeats.has(place.id)}
								aria-label={`Seat ${place.id}, ${seatInfo(place.id).kind.toLowerCase()}${takenSeats.has(place.id) ? ', taken' : ''}`}
								data-legroom={legroomRows.has(place.row) ? '' : undefined}
								{...stylex.attrs(
									s.seat,
									s.place(place.row - 9, lineOf(place.line)),
								)}
							/>
						)}
					</For>
				</ToggleGroup>
			</div>
			<div {...stylex.attrs(s.panel)}>
				<p {...stylex.attrs(s.id)}>{chosen() ?? '—'}</p>
				<p {...stylex.attrs(s.kind)}>
					{info()
						? `${info()!.kind}${info()!.legroom ? ' · extra legroom' : ''}`
						: 'Pick an open seat'}
				</p>
				<p {...stylex.attrs(s.price)}>{info() ? `$${info()!.price}` : ''}</p>
				<Button
					{...button()}
					disabled={!chosen()}
					onClick={async () => {
						await wait(900)
						setHeld(chosen() ?? '')
					}}
				>
					{held() && held() === chosen() ? (
						<>
							<IconCheck aria-hidden="true" {...buttonStyle().icon()} /> Seat
							held
						</>
					) : (
						'Hold seat'
					)}
				</Button>
			</div>
		</div>
	)
}
