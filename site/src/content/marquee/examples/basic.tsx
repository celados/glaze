import { Marquee } from '@celados/glaze/marquee'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	frame: { width: 420 },
	item: {
		color: colors.mutedForeground,
		fontSize: size.text,
		whiteSpace: 'nowrap',
	},
	link: { color: colors.foreground, fontSize: size.text, whiteSpace: 'nowrap' },
})

const customers = [
	'Northwind',
	'Contoso',
	'Fabrikam',
	'Tailspin',
	'Litware',
	'Adatum',
]

export default function MarqueeBasic() {
	return (
		<div {...stylex.attrs(s.frame)}>
			<Marquee aria-label="Customers">
				<For each={customers}>
					{(name) => <span {...stylex.attrs(s.item)}>{name}</span>}
				</For>
				<a href="#customers" {...stylex.attrs(s.link)}>
					All customers
				</a>
			</Marquee>
		</div>
	)
}
