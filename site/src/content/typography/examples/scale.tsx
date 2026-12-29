import { text, type TextRole } from '@celados/glaze/stylex/text'
import { spacing } from '@celados/glaze/tokens.stylex'
import { sizes } from '@celados/glaze/tokens/sizes.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	ladders: {
		display: 'grid',
		gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
		gap: spacing.space6,
		width: '100%',
	},
	ladder: { display: 'grid', gap: spacing.space3, alignContent: 'start' },
	row: {
		display: 'grid',
		gridTemplateColumns: '64px 1fr',
		alignItems: 'baseline',
		gap: spacing.space3,
	},
})

const roles: { role: TextRole; sample: string }[] = [
	{ role: 'display', sample: 'Q3 review' },
	{ role: 'heading', sample: 'Revenue by region' },
	{ role: 'title', sample: 'Invite teammates' },
	{ role: 'subtitle', sample: 'Share the workspace' },
	{ role: 'body', sample: 'Members can edit every page.' },
	{ role: 'caption', sample: 'Updated 3 minutes ago' },
]

function Ladder(props: { label: string; compact?: boolean }) {
	return (
		<div {...stylex.props(...(props.compact ? sizes.compact : []), s.ladder)}>
			<span {...text({ role: 'caption', tone: 'muted' })}>{props.label}</span>
			<For each={roles}>
				{(r) => (
					<div {...stylex.props(s.row)}>
						<span {...text({ role: 'caption', tone: 'muted' })}>{r.role}</span>
						<span {...text({ role: r.role })}>{r.sample}</span>
					</div>
				)}
			</For>
		</div>
	)
}

export default function TypographyScale() {
	return (
		<div {...stylex.props(s.ladders)}>
			<Ladder label="default" />
			<Ladder label="sizes.compact" compact />
		</div>
	)
}
