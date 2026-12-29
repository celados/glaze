import {
	Menu,
	MenuContent,
	MenuContextTrigger,
	MenuItem,
	MenuSeparator,
} from '@celados/glaze/menu'
import { colors, shape, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
	},
	area: {
		display: 'grid',
		placeItems: 'center',
		width: 320,
		height: 160,
		borderWidth: 1,
		borderStyle: 'dashed',
		borderColor: colors.border,
		borderRadius: shape.container,
		fontSize: size.text,
		color: colors.mutedForeground,
	},
	readout: { margin: 0, fontSize: size.text, color: colors.mutedForeground },
})

export default function MenuContext() {
	const [picked, setPicked] = createSignal('nothing yet')
	return (
		<div {...stylex.props(s.column)}>
			<Menu onAction={(value) => setPicked(value)}>
				<MenuContextTrigger
					tabindex={0}
					aria-label="Canvas"
					{...stylex.props(s.area)}
				>
					Right-click here
				</MenuContextTrigger>
				<MenuContent>
					<MenuItem value="back" label="Back" />
					<MenuItem value="forward" label="Forward" disabled />
					<MenuItem value="reload" label="Reload" />
					<MenuSeparator />
					<MenuItem value="inspect" label="Inspect" />
				</MenuContent>
			</Menu>
			<p {...stylex.props(s.readout)}>Picked: {picked()}</p>
		</div>
	)
}
