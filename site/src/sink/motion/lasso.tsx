import { IconCookie } from '@celados/glaze/icons'
import {
	brand,
	colors,
	fixed,
	font,
	motion,
	typography,
} from '@celados/glaze/tokens.stylex'
import {
	infoScale,
	successScale,
} from '@celados/glaze/tokens/status-scales.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { PinParts, PINS } from './lasso-plan'

const picked = ':is([data-selected], [data-lassoed])'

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
	// A paper map: the status scales' light steps for land and water.
	map: {
		position: 'relative',
		overflow: 'hidden',
		borderRadius: 14,
		backgroundColor: successScale.step2,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
		cursor: 'crosshair',
		touchAction: 'none',
		userSelect: 'none',
	},
	road: {
		position: 'absolute',
		pointerEvents: 'none',
		backgroundColor: fixed.white,
		boxShadow: `0 0 0 1px ${successScale.step6}`,
	},
	roadA: {
		left: '-10%',
		right: '-10%',
		top: '46%',
		height: 8,
		rotate: '-8deg',
	},
	roadB: {
		top: '-10%',
		bottom: '-10%',
		left: '48%',
		width: 8,
		rotate: '14deg',
	},
	river: {
		position: 'absolute',
		pointerEvents: 'none',
		right: '-20%',
		bottom: '-30%',
		width: '70%',
		height: '50%',
		borderRadius: '50%',
		backgroundColor: infoScale.step5,
	},
	pin: {
		position: 'absolute',
		display: 'grid',
		placeItems: 'center',
		width: 28,
		height: 28,
		padding: 0,
		boxSizing: 'border-box',
		borderWidth: 2,
		borderStyle: 'solid',
		borderColor: fixed.white,
		borderRadius: '50% 50% 50% 4px',
		backgroundColor: { default: infoScale.step12, [picked]: brand.accent },
		color: { default: fixed.white, [picked]: brand.accentForeground },
		boxShadow: `0 4px 10px -4px ${colors.scrim}`,
		transform: 'translate(-50%, -100%) rotate(-45deg)',
		cursor: 'pointer',
		scale: { default: null, [picked]: 1.12 },
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 2,
		transitionProperty: 'background-color, scale',
		transitionDuration: motion.moderateDuration,
	},
	glyph: { rotate: '45deg' },
	lasso: {
		boxSizing: 'border-box',
		borderWidth: 1.5,
		borderStyle: 'solid',
		borderColor: brand.accent,
		borderRadius: 4,
		backgroundColor: `color-mix(in oklab, ${brand.accent} 14%, transparent)`,
	},
	status: {
		position: 'absolute',
		left: 12,
		bottom: 10,
		margin: 0,
		paddingBlock: 4,
		paddingInline: 8,
		borderRadius: 7,
		backgroundColor: `color-mix(in oklab, ${fixed.white} 90%, transparent)`,
		color: successScale.step12,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.3,
		pointerEvents: 'none',
	},
})

/** Drag a box across the map to select the pins under it; click a pin to choose it, Shift-click to add it. */
export default function PinLasso() {
	return (
		<div {...stylex.attrs(s.fill)}>
			<PinParts.Root {...stylex.attrs(s.map)}>
				{(state) => (
					<>
						<span aria-hidden="true" {...stylex.attrs(s.road, s.roadA)} />
						<span aria-hidden="true" {...stylex.attrs(s.road, s.roadB)} />
						<span aria-hidden="true" {...stylex.attrs(s.river)} />
						<For each={Object.keys(PINS)}>
							{(key) => (
								<PinParts.Pin value={key} {...stylex.attrs(s.pin)}>
									<IconCookie
										size={14}
										aria-hidden="true"
										{...stylex.attrs(s.glyph)}
									/>
								</PinParts.Pin>
							)}
						</For>
						<PinParts.Rect {...stylex.attrs(s.lasso)} />
						<p {...stylex.attrs(s.status)} aria-live="polite">
							{state.count
								? `${state.count} ${state.count === 1 ? 'pin' : 'pins'} selected`
								: 'Drag across the map'}
						</p>
					</>
				)}
			</PinParts.Root>
		</div>
	)
}
