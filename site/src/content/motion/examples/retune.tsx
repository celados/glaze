import { Switch } from '@celados/glaze/switch'
import { motionTheme } from '@celados/glaze/tokens'
import { spacing } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	row: { display: 'flex', flexWrap: 'wrap', gap: spacing.space6 },
})

// The Switch thumb rides the `moderate` tier. motionTheme() writes every value
// of the tier (the JS spring, its exit, the CSS spring curve) as custom
// properties, so the whole subtree follows the retuned tier.
const slower = motionTheme({
	moderate: { duration: 0.6, bounce: 0.3, exit: { duration: 0.3 } },
})

export default function MotionRetune() {
	return (
		<div {...stylex.attrs(s.row)}>
			<Switch label="Stock moderate" />
			<div style={slower}>
				<Switch label="0.6s, bounce 0.3" />
			</div>
		</div>
	)
}
