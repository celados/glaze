import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { SwatchParts } from './palette-plan'
import { createFlip } from './shared'

const preview = ':is([data-drag-preview])'

const s = stylex.create({
	palette: { display: 'flex', flexDirection: 'column', gap: 12 },
	head: {
		display: 'flex',
		alignItems: 'baseline',
		justifyContent: 'space-between',
		gap: 12,
	},
	label: {
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	count: {
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
	swatches: {
		position: 'relative',
		display: 'grid',
		gridTemplateColumns: 'repeat(4, 52px)',
		gap: 10,
	},
	swatch: {
		position: 'relative',
		width: 52,
		height: 52,
		borderRadius: shape.panel,
		boxShadow: {
			default: `inset 0 0 0 1px ${colors.border}`,
			[preview]: `0 16px 28px -10px ${colors.scrim}`,
		},
		cursor: { default: 'grab', [preview]: 'grabbing' },
		touchAction: 'none',
		userSelect: 'none',
		outlineWidth: {
			default: 0,
			':is([data-selected])': 2,
			':focus-visible': 2,
		},
		outlineStyle: 'solid',
		outlineColor: {
			default: colors.cardForeground,
			':focus-visible': brand.focusRing,
		},
		outlineOffset: { default: 2, ':focus-visible': 4 },
		opacity: {
			default: null,
			':is([data-moving]:not([data-drag-preview]))': 0.35,
		},
		scale: { default: null, [preview]: 1.08 },
		transitionProperty: 'box-shadow, opacity',
		transitionDuration: motion.moderateDuration,
		// The drag preview carries the count of swatches it moves.
		'--badge': {
			default: 'none',
			':is([data-drag-preview][data-drag-count])': 'grid',
		},
		'::after': {
			content: 'counter(mo-count)',
			counterReset: 'mo-count var(--drag-count)',
			position: 'absolute',
			top: -8,
			right: -8,
			display: 'var(--badge)',
			placeItems: 'center',
			minWidth: 22,
			height: 22,
			paddingInline: 6,
			boxSizing: 'border-box',
			borderRadius: shape.round,
			backgroundColor: colors.cardForeground,
			color: colors.card,
			fontSize: typography.fontSize2,
			fontVariationSettings: font.semibold,
			lineHeight: 1,
		},
	},
})

/** Select a few swatches (Shift- or Cmd-click, or Shift + arrows), then drag one: the selection moves together. */
export default function SwatchGrid() {
	let root: HTMLElement | undefined
	return (
		<SwatchParts.Root ref={(el) => (root = el)} {...stylex.props(s.palette)}>
			{(state) => {
				createFlip(
					() => root,
					() => state.order.join(),
				)
				return (
					<>
						<div {...stylex.props(s.head)}>
							<span {...stylex.props(s.label)}>Brand palette</span>
							<span {...stylex.props(s.count)}>
								{state.count
									? `${state.count} selected`
									: 'Shift-click to pick more'}
							</span>
						</div>
						<div {...stylex.props(s.swatches)}>
							<For each={state.order}>
								{(key) => (
									<SwatchParts.Swatch value={key} {...stylex.props(s.swatch)} />
								)}
							</For>
						</div>
					</>
				)
			}}
		</SwatchParts.Root>
	)
}
