import { IconMinus, IconPlus } from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { brand, colors, font, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { Meter, MeterValue } from '@ui-sdk/solid/meter'
import { createSignal } from 'solid-js'

import { text } from './shared'

const GOAL = 52

const s = stylex.create({
	goal: {
		display: 'flex',
		alignItems: 'center',
		gap: 14,
		width: '100%',
		maxWidth: 270,
	},
	ring: {
		display: 'grid',
		flex: 'none',
		placeItems: 'center',
		width: 100,
		height: 100,
	},
	arc: {
		gridArea: '1 / 1',
		width: '100%',
		height: '100%',
		borderRadius: '50%',
		backgroundImage: `conic-gradient(${brand.accent} var(--meter-value), color-mix(in oklab, ${colors.cardForeground} 22%, transparent) 0)`,
		maskImage:
			'radial-gradient(farthest-side, transparent calc(100% - 11px), black calc(100% - 10px))',
	},
	face: {
		gridArea: '1 / 1',
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
	},
	num: {
		fontSize: typography.fontSize8,
		lineHeight: 1,
		fontVariationSettings: font.semibold,
		fontVariantNumeric: 'tabular-nums',
	},
	of: { fontSize: typography.fontSize2 },
	side: {
		display: 'flex',
		flexDirection: 'column',
		gap: 4,
		minWidth: 0,
	},
	left: {
		fontSize: typography.fontSize8,
		lineHeight: 1.05,
		fontVariationSettings: font.semibold,
		whiteSpace: 'nowrap',
	},
	actions: { display: 'flex', gap: 6, marginTop: 8 },
	wrap: { whiteSpace: 'normal' },
	// Outlined, so it reads on a solid ground as well as on the page.
	minus: {
		backgroundColor: 'transparent',
		boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${colors.cardForeground} 55%, transparent)`,
		color: colors.cardForeground,
	},
})

/** A meter drawn as a ring. */
export default function ReadingGoal() {
	const [read, setRead] = createSignal(34)
	return (
		<div {...stylex.attrs(s.goal)}>
			<Meter
				value={read()}
				max={GOAL}
				aria-label="2026 reading goal"
				format={(value) => String(value)}
				getValueLabel={(value) => `${value} of ${GOAL} books`}
				{...stylex.attrs(s.ring)}
			>
				<span aria-hidden="true" {...stylex.attrs(s.arc)} />
				<span {...stylex.attrs(s.face)}>
					<MeterValue {...stylex.attrs(s.num)} />
					<span {...stylex.attrs(text.sub, s.of)}>of {GOAL} books</span>
				</span>
			</Meter>
			<div {...stylex.attrs(s.side)}>
				<span {...stylex.attrs(text.label)}>2026 reading goal</span>
				<span {...stylex.attrs(s.left)}>
					{read() >= GOAL ? 'Goal met' : `${GOAL - read()} to go`}
				</span>
				<span {...stylex.attrs(text.sub, s.wrap)}>
					{read() >= GOAL
						? 'Every book now is a bonus.'
						: 'Ahead of pace for December.'}
				</span>
				<div {...stylex.attrs(s.actions)}>
					<button
						type="button"
						aria-label="Remove a book"
						disabled={read() <= 0}
						onClick={() => setRead((value) => Math.max(0, value - 1))}
						{...button(
							{ variant: 'secondary', iconOnly: true, size: 'compact' },
							s.minus,
						)}
					>
						<IconMinus {...buttonStyle().icon()} />
					</button>
					<button
						type="button"
						disabled={read() >= GOAL}
						onClick={() => setRead((value) => Math.min(GOAL, value + 1))}
						{...button({ size: 'compact', leadingIcon: true })}
					>
						<IconPlus {...buttonStyle().icon()} />
						Log a book
					</button>
				</div>
			</div>
		</div>
	)
}
