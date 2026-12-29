import { Marquee } from '@celados/glaze/marquee'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	frame: { width: 200, height: 180 },
	item: { color: colors.mutedForeground, fontSize: size.text },
})

const updates = [
	'Build 2.4.1 deployed',
	'312 tests passed',
	'Docs regenerated',
	'Cache warmed',
	'Search reindexed',
]

export default function MarqueeVertical() {
	return (
		<div {...stylex.props(s.frame)}>
			<Marquee aria-label="Updates" vertical>
				<For each={updates}>
					{(update) => <span {...stylex.props(s.item)}>{update}</span>}
				</For>
			</Marquee>
		</div>
	)
}
