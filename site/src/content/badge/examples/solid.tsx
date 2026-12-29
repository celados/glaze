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

export default function BadgeSolid() {
	return (
		<div {...stylex.props(s.row)}>
			<Badge color={violet.system}>Fiction</Badge>
			<Badge color={amber.system}>Science</Badge>
			<Badge color={green.system}>Philosophy</Badge>
			<Badge color={blue.system}>History</Badge>
			<Badge color={rose.system}>Poetry</Badge>
		</div>
	)
}
