import { colors, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { WheelPicker } from '~/patterns/effects/wheel-picker'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
	},
	wheels: { display: 'flex', gap: 8 },
	wheel: { width: 72 },
	caption: {
		fontSize: typography.fontSize2,
		color: colors.mutedForeground,
		fontVariantNumeric: 'tabular-nums',
	},
})

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
const MINUTES = Array.from({ length: 12 }, (_, i) =>
	String(i * 5).padStart(2, '0'),
)

export default function WheelPickerBasic() {
	const [hour, setHour] = createSignal('07'),
		[minute, setMinute] = createSignal('30')
	return (
		<div {...stylex.attrs(s.column)}>
			<div {...stylex.attrs(s.wheels)}>
				<WheelPicker
					aria-label="Hour"
					options={HOURS}
					value={hour()}
					onValueChange={setHour}
					visibleCount={7}
					styles={s.wheel}
				/>
				<WheelPicker
					aria-label="Minute"
					options={MINUTES}
					value={minute()}
					onValueChange={setMinute}
					visibleCount={7}
					styles={s.wheel}
				/>
			</div>
			<span {...stylex.attrs(s.caption)}>
				Alarm at {hour()}:{minute()}
			</span>
		</div>
	)
}
