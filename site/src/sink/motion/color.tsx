import {
	brand,
	colors,
	fixed,
	font,
	motion,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

import { HUE, hsvToHex, PadParts } from './color-plan'

const s = stylex.create({
	color: {
		display: 'flex',
		alignItems: 'stretch',
		gap: 16,
		width: '100%',
		maxWidth: 256,
	},
	// The pad draws the color model itself: white to the hue across, black up.
	pad: {
		position: 'relative',
		flex: 1,
		height: 150,
		borderRadius: 12,
		backgroundImage: `linear-gradient(to top, ${fixed.black}, transparent), linear-gradient(to right, ${fixed.white}, hsl(calc(var(--hue) * 1deg) 100% 50%))`,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
		cursor: 'crosshair',
		touchAction: 'none',
		userSelect: 'none',
	},
	thumb: {
		width: 20,
		height: 20,
		boxSizing: 'border-box',
		borderWidth: 3,
		borderStyle: 'solid',
		borderColor: fixed.white,
		borderRadius: '50%',
		boxShadow: `0 0 0 1px ${colors.scrim}, 0 4px 10px ${colors.scrim}`,
		transform: 'translate(-50%, -50%)',
		cursor: 'grab',
		scale: { default: null, ':is(:active *)': 1.15 },
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 3,
		transitionProperty: 'scale',
		transitionDuration: motion.moderateDuration,
	},
	side: {
		display: 'flex',
		flexDirection: 'column',
		justifyContent: 'flex-end',
		gap: 4,
		width: 76,
	},
	swatch: (background: string) => ({
		width: '100%',
		height: 54,
		marginBottom: 'auto',
		borderRadius: 12,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
		backgroundColor: background,
	}),
	label: {
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	hex: {
		fontFamily: font.mono,
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
	},
	sv: {
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
})

/** Drag across the pad (saturation across, brightness up), or focus the thumb and use the arrows. */
export default function ColorPad() {
	return (
		<PadParts.Root {...stylex.props(s.color)}>
			{(state) => {
				const hex = () =>
					hsvToHex(HUE, state.color.s / 100, state.color.v / 100)
				return (
					<>
						<PadParts.Pad {...stylex.props(s.pad)}>
							<PadParts.Thumb {...stylex.props(s.thumb)} />
						</PadParts.Pad>
						<div {...stylex.props(s.side)}>
							<span
								{...stylex.props(
									s.swatch(
										hsvToHex(HUE, state.color.s / 100, state.color.v / 100),
									),
								)}
							/>
							<span {...stylex.props(s.label)}>Accent</span>
							<span {...stylex.props(s.hex)}>{hex()}</span>
							<span {...stylex.props(s.sv)}>
								S {state.color.s} · B {state.color.v}
							</span>
						</div>
					</>
				)
			}}
		</PadParts.Root>
	)
}
