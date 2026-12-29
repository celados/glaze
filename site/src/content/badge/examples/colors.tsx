import { Badge } from '@celados/glaze/badge'
import * as amber from '@celados/glaze/tokens/brands/amber.stylex'
import * as blue from '@celados/glaze/tokens/brands/blue.stylex'
import * as cyan from '@celados/glaze/tokens/brands/cyan.stylex'
import * as green from '@celados/glaze/tokens/brands/green.stylex'
import * as indigo from '@celados/glaze/tokens/brands/indigo.stylex'
import * as jade from '@celados/glaze/tokens/brands/jade.stylex'
import * as lime from '@celados/glaze/tokens/brands/lime.stylex'
import * as orange from '@celados/glaze/tokens/brands/orange.stylex'
import * as pink from '@celados/glaze/tokens/brands/pink.stylex'
import * as plum from '@celados/glaze/tokens/brands/plum.stylex'
import * as purple from '@celados/glaze/tokens/brands/purple.stylex'
import * as red from '@celados/glaze/tokens/brands/red.stylex'
import * as rose from '@celados/glaze/tokens/brands/rose.stylex'
import * as teal from '@celados/glaze/tokens/brands/teal.stylex'
import * as violet from '@celados/glaze/tokens/brands/violet.stylex'
import * as yellow from '@celados/glaze/tokens/brands/yellow.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 12 },
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
})

// The app accent, gray, then the brand bundles, in hue order.
const colors = [
	['Accent', 'accent'],
	['Gray', 'gray'],
	['Red', red.system],
	['Orange', orange.system],
	['Amber', amber.system],
	['Yellow', yellow.system],
	['Lime', lime.system],
	['Green', green.system],
	['Jade', jade.system],
	['Teal', teal.system],
	['Cyan', cyan.system],
	['Blue', blue.system],
	['Indigo', indigo.system],
	['Violet', violet.system],
	['Purple', purple.system],
	['Plum', plum.system],
	['Pink', pink.system],
	['Rose', rose.system],
] as const

export default function BadgeColors() {
	return (
		<div {...stylex.attrs(s.column)}>
			<div {...stylex.attrs(s.row)}>
				<For each={colors}>
					{([label, color]) => <Badge color={color}>{label}</Badge>}
				</For>
			</div>
			<div {...stylex.attrs(s.row)}>
				<For each={colors}>
					{([label, color]) => (
						<Badge variant="dot" color={color}>
							{label}
						</Badge>
					)}
				</For>
			</div>
		</div>
	)
}
