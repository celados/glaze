import { IconLock } from '@celados/glaze/icons'
import {
	brand,
	brandScale,
	colors,
	font,
	motion,
	shadows,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { success, warning } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { SlideParts } from './slide-plan'

const BARS = [38, 52, 46, 70, 88]
const CORNERS = ['nw', 'ne', 'sw', 'se'] as const

const canHover = '@media (hover: hover) and (pointer: fine)'
const selected = ':is([aria-selected="true"])'

const s = stylex.create({
	slide: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 10,
	},
	board: {
		width: 246,
		height: 138,
		borderRadius: shape.small,
		backgroundColor: colors.card,
		boxShadow: shadows.shadow5,
		color: colors.cardForeground,
	},
	layer: {
		borderRadius: shape.mark,
		userSelect: 'none',
		cursor: { default: 'grab', ':is([data-dragging])': 'grabbing' },
		boxShadow: {
			default: null,
			':hover': {
				default: null,
				[canHover]: `0 0 0 1px color-mix(in oklab, ${brand.accent} 60%, transparent)`,
			},
			[selected]: `0 0 0 1px ${brand.accent}`,
		},
		transitionProperty: 'box-shadow',
		transitionDuration: motion.moderateDuration,
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 2,
	},
	title: {
		paddingInline: 2,
		fontFamily: font.sans,
		fontSize: 19,
		lineHeight: '24px',
		fontVariationSettings: font.semibold,
		whiteSpace: 'nowrap',
	},
	chart: {
		display: 'flex',
		alignItems: 'flex-end',
		gap: 5,
		paddingBlock: '6px 0',
		paddingInline: 8,
		borderBottomWidth: 1.5,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.borderStrong,
		borderRadius: 0,
	},
	bar: {
		flex: 1,
		borderStartStartRadius: 3,
		borderStartEndRadius: 3,
		backgroundColor: brandScale.step6,
	},
	barLast: { backgroundColor: brand.accent },
	barHeight: (height: string) => ({ height }),
	callout: {
		display: 'grid',
		placeItems: 'center',
		borderRadius: shape.round,
		backgroundColor: success.soft,
		color: success.text,
		fontSize: typography.fontSize2,
		lineHeight: 1,
		fontVariationSettings: font.semibold,
		whiteSpace: 'nowrap',
	},
	stripe: {
		display: 'grid',
		placeItems: 'center',
		borderRadius: 3,
		backgroundImage: `repeating-linear-gradient(135deg, ${warning.primary} 0 6px, ${warning.primaryHover} 6px 12px)`,
		color: warning.primaryForeground,
		cursor: 'not-allowed',
	},
	bounds: {
		position: 'absolute',
		outlineWidth: 1,
		outlineStyle: 'solid',
		outlineColor: brand.accent,
		outlineOffset: 3,
		pointerEvents: 'none',
	},
	corner: {
		position: 'absolute',
		width: 7,
		height: 7,
		boxSizing: 'border-box',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: brand.accent,
		backgroundColor: colors.card,
	},
	nw: { top: -7, left: -7 },
	ne: { top: -7, right: -7 },
	sw: { bottom: -7, left: -7 },
	se: { bottom: -7, right: -7 },
	foot: {
		display: 'flex',
		justifyContent: 'space-between',
		width: 246,
		margin: 0,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
	xy: {
		'::before': {
			content: '"X " attr(data-x) "   Y " attr(data-y)',
			color: colors.cardForeground,
			whiteSpace: 'pre',
		},
	},
})

/** Click selects, Shift-click groups, drag moves the group; arrows move focus, Alt + arrows nudge, Space toggles. */
export default function SlideGroup() {
	return (
		<SlideParts.Root {...stylex.attrs(s.slide)}>
			{(state) => (
				<>
					<SlideParts.Board
						aria-label="Slide layers"
						{...stylex.attrs(s.board)}
					>
						<SlideParts.Layer value="title" {...stylex.attrs(s.layer, s.title)}>
							Q4 revenue
						</SlideParts.Layer>
						<SlideParts.Layer value="chart" {...stylex.attrs(s.layer, s.chart)}>
							<For each={BARS}>
								{(height, index) => (
									<i
										{...stylex.attrs(
											s.bar,
											index() === BARS.length - 1 && s.barLast,
											s.barHeight(`${height}%`),
										)}
									/>
								)}
							</For>
						</SlideParts.Layer>
						<SlideParts.Layer
							value="callout"
							{...stylex.attrs(s.layer, s.callout)}
						>
							+18% vs Q3
						</SlideParts.Layer>
						<SlideParts.Layer
							value="stripe"
							{...stylex.attrs(s.layer, s.stripe)}
						>
							<IconLock size={14} aria-hidden="true" />
						</SlideParts.Layer>
						<SlideParts.Bounds {...stylex.attrs(s.bounds)}>
							<For each={CORNERS}>
								{(corner) => <i {...stylex.attrs(s.corner, s[corner])} />}
							</For>
						</SlideParts.Bounds>
					</SlideParts.Board>
					<p {...stylex.attrs(s.foot)}>
						<span>
							{state.selected.length
								? `${state.selected.length} selected`
								: 'Shift-click to group'}
						</span>
						<SlideParts.Readout {...stylex.attrs(s.xy)} />
					</p>
				</>
			)}
		</SlideParts.Root>
	)
}
