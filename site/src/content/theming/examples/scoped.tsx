import { button } from '@celados/glaze/stylex/button'
import { text } from '@celados/glaze/stylex/text'
import { Switch } from '@celados/glaze/switch'
import { colors, shape, spacing } from '@celados/glaze/tokens.stylex'
import * as violet from '@celados/glaze/tokens/brands/violet.stylex'
import { sizes } from '@celados/glaze/tokens/sizes.stylex'
import { themes } from '@celados/glaze/tokens/themes.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	regions: {
		display: 'grid',
		gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
		gap: spacing.space4,
		width: '100%',
	},
	region: {
		display: 'grid',
		gap: spacing.space3,
		justifyItems: 'start',
		padding: spacing.space4,
		borderRadius: shape.container,
		backgroundColor: colors.background,
		color: colors.foreground,
		colorScheme: colors.scheme,
	},
})

function Panel(props: { label: string }) {
	return (
		<>
			<span {...text({ role: 'caption', tone: 'muted' })}>{props.label}</span>
			<Switch label="Notifications" defaultChecked />
			<button type="button" {...button()}>
				Publish
			</button>
		</>
	)
}

export default function ThemingScoped() {
	return (
		<div {...stylex.props(s.regions)}>
			<div {...stylex.props(s.region)}>
				<Panel label="The page's theme" />
			</div>
			<div
				{...stylex.props(
					...themes.dark,
					...violet.dark,
					...sizes.compact,
					s.region,
				)}
			>
				<Panel label="themes.dark, violet.dark, sizes.compact" />
			</div>
		</div>
	)
}
