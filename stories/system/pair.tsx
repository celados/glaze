import type { JSX } from '@solidjs/web'

import * as stylex from '@stylexjs/stylex'

import { colors, spacing } from '../../src/styles/tokens.stylex'
import { text } from '../../src/stylex/text'

// Shared frame of the System pages: a ❌/✅ pair per rule of
// skills/glaze/references/system.md. The rule text lives in the skill; a pair
// carries one short caption per side.

const s = stylex.create({
	page: {
		display: 'grid',
		gap: spacing.space6,
		padding: spacing.space6,
		maxWidth: 880,
	},
	pairs: {
		display: 'grid',
		gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
		gap: spacing.space4,
	},
	card: {
		display: 'grid',
		gap: spacing.space3,
		alignContent: 'start',
		padding: spacing.space4,
		borderRadius: 12,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
	},
})

export function Page(props: { children?: JSX.Element }) {
	return <div {...stylex.props(s.page)}>{props.children}</div>
}

export function Pair(props: {
	/** What the ❌ side does wrong. */
	rule: string
	/** The Glaze API the ✅ side uses. */
	fix: string
	bad: () => JSX.Element
	good: () => JSX.Element
}) {
	return (
		<div {...stylex.props(s.pairs)}>
			<div {...stylex.props(s.card)}>
				<span {...text({ role: 'caption', tone: 'danger' })}>
					❌ {props.rule}
				</span>
				{props.bad()}
			</div>
			<div {...stylex.props(s.card)}>
				<span {...text({ role: 'caption', tone: 'muted' })}>
					✅ {props.fix}
				</span>
				{props.good()}
			</div>
		</div>
	)
}
