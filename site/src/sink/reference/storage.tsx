import { Meter, MeterIndicator, MeterTrack } from '@celados/glaze/meter'
import { colors, font, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	storage: { width: '100%', maxWidth: 240 },
	lead: {
		margin: 0,
		fontSize: typography.fontSize5,
		color: colors.mutedForeground,
	},
	number: {
		margin: 0,
		fontSize: 60,
		lineHeight: 1,
		letterSpacing: typography.letterSpacing9,
		fontVariationSettings: font.normal,
		whiteSpace: 'nowrap',
	},
	unit: { fontSize: 28, color: colors.mutedForeground },
	meter: { marginTop: 16 },
	of: {
		margin: 0,
		marginTop: 8,
		fontSize: typography.fontSize4,
		color: colors.mutedForeground,
	},
})

/** A storage reading: the `meter` role, not a progress bar. */
export default function Storage() {
	return (
		<div {...stylex.props(s.storage)}>
			<p {...stylex.props(s.lead)}>Using</p>
			<p {...stylex.props(s.number)}>
				14.2<span {...stylex.props(s.unit)}> GB</span>
			</p>
			<Meter value={71} aria-label="Storage used" styles={s.meter}>
				<MeterTrack>
					<MeterIndicator />
				</MeterTrack>
			</Meter>
			<p {...stylex.props(s.of)}>of 20 GB on your plan</p>
		</div>
	)
}
