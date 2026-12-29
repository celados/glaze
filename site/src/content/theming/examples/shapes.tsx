import { button } from '@celados/glaze/stylex/button'
import { input } from '@celados/glaze/stylex/input'
import { text } from '@celados/glaze/stylex/text'
import { spacing } from '@celados/glaze/tokens.stylex'
import { shapes, type ShapeId } from '@celados/glaze/tokens/shapes.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	levels: {
		display: 'grid',
		gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
		gap: spacing.space5,
		width: '100%',
	},
	level: { display: 'grid', gap: spacing.space2, justifyItems: 'start' },
})

const levels: ShapeId[] = ['none', 'small', 'rounded', 'large', 'pill', 'sharp']

export default function ThemingShapes() {
	return (
		<div {...stylex.props(s.levels)}>
			<For each={levels}>
				{(level) => (
					<div {...stylex.props(...shapes[level], s.level)}>
						<span {...text({ role: 'caption', tone: 'muted' })}>
							shapes.{level}
						</span>
						<input aria-label="Name" placeholder="Name" {...input()} />
						<button type="button" {...button({ variant: 'secondary' })}>
							Save
						</button>
					</div>
				)}
			</For>
		</div>
	)
}
