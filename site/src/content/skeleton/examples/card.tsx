import { skeleton } from '@celados/glaze/stylex/skeleton'
import { colors, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	card: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		width: 320,
		maxWidth: '100%',
		padding: 16,
		boxSizing: 'border-box',
		borderRadius: shape.panel,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
	},
	row: { display: 'flex', alignItems: 'center', gap: 12 },
	lines: { display: 'flex', flexDirection: 'column', gap: 8, flexGrow: 1 },
	avatar: { width: 32 },
	title: { height: 12, width: '60%' },
	meta: { height: 10, width: '35%' },
	media: { height: 120 },
	text: { height: 10 },
	short: { width: '70%' },
})

export default function SkeletonCard() {
	return (
		<div aria-busy="true" aria-label="Loading post" {...stylex.props(s.card)}>
			<div {...stylex.props(s.row)}>
				<span aria-hidden="true" {...skeleton({ shape: 'circle' }, s.avatar)} />
				<div {...stylex.props(s.lines)}>
					<span aria-hidden="true" {...skeleton({ shape: 'line' }, s.title)} />
					<span aria-hidden="true" {...skeleton({ shape: 'line' }, s.meta)} />
				</div>
			</div>
			<span aria-hidden="true" {...skeleton({}, s.media)} />
			<span aria-hidden="true" {...skeleton({ shape: 'line' }, s.text)} />
			<span
				aria-hidden="true"
				{...skeleton({ shape: 'line' }, s.text, s.short)}
			/>
		</div>
	)
}
