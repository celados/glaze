import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { Badge } from '../../src/components/badge'
import { Marquee, type MarqueeProps } from '../../src/components/marquee'
import { colors, size } from '../../src/styles/tokens.stylex'

// Marquee states (style-only, `stylex/marquee`). The e2e is
// tests/storybook/marquee.spec.ts.

const s = stylex.create({
	frame: { width: 420 },
	column: { height: 180, width: 200 },
	item: {
		color: colors.mutedForeground,
		fontSize: size.text,
		whiteSpace: 'nowrap',
	},
	link: { color: colors.foreground, fontSize: size.text },
})

const names = [
	'Northwind',
	'Contoso',
	'Fabrikam',
	'Tailspin',
	'Litware',
	'Adatum',
]

/** Customer names scrolling past, with a link among them. */
export function MarqueeLogos(props: Omit<MarqueeProps, 'children'>) {
	return (
		<div {...stylex.props(props.vertical ? s.column : s.frame)}>
			<Marquee aria-label="Customers" {...props}>
				<For each={names}>
					{(name) => <span {...stylex.props(s.item)}>{name}</span>}
				</For>
				<a href="#customers" {...stylex.props(s.link)}>
					All customers
				</a>
			</Marquee>
		</div>
	)
}

/** Badges as items. */
export function MarqueeBadges() {
	return (
		<div {...stylex.props(s.frame)}>
			<Marquee aria-label="Tags" duration={12}>
				<For each={['Design', 'Motion', 'Tokens', 'Docs', 'Tests']}>
					{(tag) => <Badge>{tag}</Badge>}
				</For>
			</Marquee>
		</div>
	)
}
