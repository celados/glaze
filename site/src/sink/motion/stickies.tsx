import {
	brand,
	colors,
	font,
	motion,
	typography,
} from '@celados/glaze/tokens.stylex'
import {
	dangerScale,
	successScale,
	warningScale,
} from '@celados/glaze/tokens/status-scales.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { NOTES, StickyParts } from './stickies-plan'

const dragging = ':is([data-dragging])'

const s = stylex.create({
	fill: {
		alignSelf: 'stretch',
		justifySelf: 'stretch',
		display: 'grid',
		minWidth: 0,
		minHeight: 0,
		marginTop: -10,
		marginInline: -10,
	},
	surface: {
		position: 'relative',
		overflow: 'hidden',
		borderRadius: 14,
		backgroundColor: `color-mix(in oklab, ${colors.card} 55%, transparent)`,
		backgroundImage: `radial-gradient(color-mix(in oklab, ${colors.cardForeground} 18%, transparent) 1px, transparent 1px)`,
		backgroundSize: '16px 16px',
	},
	// Paper notes: the status scales' light steps, whatever the page's mode.
	note: {
		position: 'absolute',
		display: 'flex',
		alignItems: 'flex-start',
		width: 108,
		height: 62,
		padding: 12,
		boxSizing: 'border-box',
		borderRadius: '4px 4px 12px 4px',
		backgroundColor: warningScale.step4,
		color: warningScale.step12,
		boxShadow: {
			default: `0 1px 2px ${colors.scrim}, 0 6px 14px -8px ${colors.scrim}`,
			[dragging]: `0 2px 4px ${colors.scrim}, 0 18px 30px -12px ${colors.scrim}`,
		},
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		cursor: { default: 'grab', [dragging]: 'grabbing' },
		touchAction: 'none',
		userSelect: 'none',
		zIndex: { default: null, [dragging]: 2 },
		scale: { default: null, [dragging]: 1.05 },
		rotate: { default: null, [dragging]: '-2deg' },
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 2,
		transitionProperty: 'box-shadow, scale, rotate',
		transitionDuration: motion.moderateSpringDuration,
		transitionTimingFunction: motion.moderateSpringEasing,
	},
	lena: { backgroundColor: successScale.step4, color: successScale.step12 },
	friday: { backgroundColor: dangerScale.step4, color: dangerScale.step12 },
	hint: {
		position: 'absolute',
		right: 12,
		bottom: 10,
		margin: 0,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.3,
		color: colors.mutedForeground,
		pointerEvents: 'none',
	},
})

/** Drag the notes anywhere on the board, or focus one and nudge it with Alt + arrows. */
export default function Stickies() {
	return (
		<div {...stylex.attrs(s.fill)}>
			<StickyParts.Root {...stylex.attrs(s.surface)}>
				<For each={Object.entries(NOTES)}>
					{([key, text]) => (
						<StickyParts.Note
							value={key}
							data-note={key}
							{...stylex.attrs(
								s.note,
								key === 'lena' && s.lena,
								key === 'friday' && s.friday,
							)}
						>
							{text}
						</StickyParts.Note>
					)}
				</For>
				<p {...stylex.attrs(s.hint)}>Alt + arrows to nudge</p>
			</StickyParts.Root>
		</div>
	)
}
