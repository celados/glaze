import { button } from '@celados/glaze/stylex/button'
import { text } from '@celados/glaze/stylex/text'
import { Switch } from '@celados/glaze/switch'
import { spacing } from '@celados/glaze/tokens.stylex'
import { scalings, type ScalingId } from '@celados/glaze/tokens/scaling.stylex'
import { shapes } from '@celados/glaze/tokens/shapes.stylex'
import { sizes } from '@celados/glaze/tokens/sizes.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	levels: {
		display: 'grid',
		gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
		gap: spacing.space5,
		width: '100%',
	},
	level: { display: 'grid', gap: spacing.space3, justifyItems: 'start' },
})

const levels: ScalingId[] = ['90%', '100%', '110%']

export default function ThemingScaling() {
	return (
		<div {...stylex.props(s.levels)}>
			<For each={levels}>
				{(level) => (
					// A nested level restates the bundles that read the unit.
					<div
						{...stylex.props(
							...scalings[level],
							...sizes.default,
							...shapes.rounded,
							s.level,
						)}
					>
						<span {...text({ role: 'caption', tone: 'muted' })}>{level}</span>
						<span {...text({ role: 'title' })}>Invite teammates</span>
						<Switch label="Can edit" defaultChecked />
						<button type="button" {...button()}>
							Send invite
						</button>
					</div>
				)}
			</For>
		</div>
	)
}
