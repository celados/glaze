import { Separator } from '@celados/glaze/separator'
import { button } from '@celados/glaze/stylex/button'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 12, width: 320 },
	row: { display: 'flex', alignItems: 'center', gap: 12 },
	grow: { flexGrow: 1 },
	or: { color: colors.mutedForeground, fontSize: size.caption },
})

export default function SeparatorDecorative() {
	return (
		<div {...stylex.attrs(s.stack)}>
			<button type="button" {...button()}>
				Sign in with passkey
			</button>
			<div {...stylex.attrs(s.row)}>
				<Separator decorative styles={s.grow} />
				<span {...stylex.attrs(s.or)}>or</span>
				<Separator decorative styles={s.grow} />
			</div>
			<button type="button" {...button({ variant: 'secondary' })}>
				Email me a link
			</button>
		</div>
	)
}
