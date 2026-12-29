import { Badge } from '@celados/glaze/badge'
import { Marquee } from '@celados/glaze/marquee'
import { For } from 'solid-js'

export default function MarqueeBadges() {
	return (
		<div style={{ width: '420px' }}>
			<Marquee aria-label="Tags" duration={12} reverse>
				<For each={['Design', 'Motion', 'Tokens', 'Docs', 'Tests']}>
					{(tag) => <Badge>{tag}</Badge>}
				</For>
			</Marquee>
		</div>
	)
}
