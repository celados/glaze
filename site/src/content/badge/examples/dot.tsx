import { Badge } from '@celados/glaze/badge'
import * as amber from '@celados/glaze/tokens/brands/amber.stylex'
import * as blue from '@celados/glaze/tokens/brands/blue.stylex'
import * as green from '@celados/glaze/tokens/brands/green.stylex'
import * as rose from '@celados/glaze/tokens/brands/rose.stylex'
import * as violet from '@celados/glaze/tokens/brands/violet.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
})

export default function BadgeDot() {
	return (
		<div {...stylex.props(s.row)}>
			<Badge variant="dot" color={violet.system}>
				Fiction
			</Badge>
			<Badge variant="dot" color={amber.system}>
				Science
			</Badge>
			<Badge variant="dot" color={green.system}>
				Philosophy
			</Badge>
			<Badge variant="dot" color={blue.system}>
				History
			</Badge>
			<Badge variant="dot" color={rose.system}>
				Poetry
			</Badge>
		</div>
	)
}
