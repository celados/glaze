import { surface } from '@celados/glaze/stylex/surface'
import { text } from '@celados/glaze/stylex/text'
import { colors, shape, spacing } from '@celados/glaze/tokens.stylex'
import { themes } from '@celados/glaze/tokens/themes.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	modes: {
		display: 'grid',
		gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
		gap: spacing.space4,
		width: '100%',
	},
	mode: {
		display: 'grid',
		gap: spacing.space3,
		padding: spacing.space4,
		borderRadius: shape.container,
		backgroundColor: colors.background,
		color: colors.foreground,
		colorScheme: colors.scheme,
	},
	card: {
		display: 'grid',
		gap: spacing.space1,
		padding: spacing.space3,
		borderRadius: shape.item,
	},
})

const modes = [
	{ name: 'themes.light', bundle: themes.light },
	{ name: 'themes.dark', bundle: themes.dark },
	{ name: 'themes.system', bundle: themes.system },
]

export default function ThemingModes() {
	return (
		<div {...stylex.props(s.modes)}>
			<For each={modes}>
				{(mode) => (
					<div {...stylex.props(...mode.bundle, s.mode)}>
						<span {...text({ role: 'caption', tone: 'muted' })}>
							{mode.name}
						</span>
						<div {...surface({ level: 3 }, s.card)}>
							<span {...text({ role: 'title' })}>Q3 plan</span>
							<span {...text({ role: 'caption', tone: 'muted' })}>
								Edited 4 minutes ago
							</span>
						</div>
					</div>
				)}
			</For>
		</div>
	)
}
