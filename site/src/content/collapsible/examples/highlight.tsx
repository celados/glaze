import {
	Collapsible,
	CollapsiblePanel,
	CollapsibleTrigger,
} from '@celados/glaze/collapsible'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		width: 320,
		maxWidth: '100%',
	},
})

const highlights = ['trigger', 'item', 'none'] as const

export default function CollapsibleHighlight() {
	return (
		<div {...stylex.attrs(s.column)}>
			<For each={highlights}>
				{(highlight) => (
					<Collapsible defaultOpen highlight={highlight}>
						<CollapsibleTrigger label={`highlight="${highlight}"`} />
						<CollapsiblePanel>
							Hover the open row to compare the tints.
						</CollapsiblePanel>
					</Collapsible>
				)}
			</For>
		</div>
	)
}
