import { IconVolume2, IconVolumeX } from '@celados/glaze/icons'
import { Slider } from '@celados/glaze/slider'
import { colors, font, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	volume: { width: '100%', maxWidth: 240, textAlign: 'center' },
	row: {
		display: 'flex',
		alignItems: 'center',
		gap: 12,
		color: colors.mutedForeground,
	},
	slider: { flex: 1 },
	value: {
		margin: 0,
		marginTop: 14,
		fontSize: 44,
		lineHeight: 1,
		fontVariationSettings: font.normal,
		fontVariantNumeric: 'tabular-nums',
		letterSpacing: typography.letterSpacing9,
	},
})

/** Drag, click or use the arrows; the reading follows. */
export default function Volume() {
	const [volume, setVolume] = createSignal(64)
	return (
		<div {...stylex.props(s.volume)}>
			<div {...stylex.props(s.row)}>
				<IconVolumeX size={16} aria-hidden="true" />
				<Slider
					variant="track"
					showValue={false}
					aria-label="Volume"
					value={volume()}
					onValueChange={(value) => setVolume(value as number)}
					styles={s.slider}
				/>
				<IconVolume2 size={16} aria-hidden="true" />
			</div>
			<p {...stylex.props(s.value)}>{volume()}%</p>
		</div>
	)
}
