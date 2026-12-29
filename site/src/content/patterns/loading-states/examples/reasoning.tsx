import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import {
	ReasoningText,
	type ReasoningTextVariant,
} from '~/patterns/agents/loading-states'

const s = stylex.create({
	grid: { display: 'grid', width: '100%', maxWidth: 384, gap: 24 },
	row: { display: 'grid', gap: 6 },
	name: { fontSize: 12, color: colors.mutedForeground },
})

const phrases = [
	'Thinking',
	'Reading the request',
	'Working through the details',
	'Preparing the answer',
]
const variants: { variant: ReasoningTextVariant; phrases: string[] }[] = [
	{ variant: 'cascade', phrases },
	{ variant: 'swap', phrases },
	{
		variant: 'scramble',
		phrases: ['Thinking', 'Searching', 'Reasoning', 'Composing'],
	},
]

export default function LoadingStatesReasoning() {
	return (
		<div {...stylex.attrs(s.grid)}>
			<For each={variants}>
				{(row) => (
					<div {...stylex.attrs(s.row)}>
						<span {...stylex.attrs(s.name)}>{row.variant}</span>
						<ReasoningText variant={row.variant} phrases={row.phrases} />
					</div>
				)}
			</For>
		</div>
	)
}
