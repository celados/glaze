import type { JSX } from '@solidjs/web'

import { brand, colors, font, shape, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { Show } from 'solid-js'

const canHover = '@media (hover: hover) and (pointer: fine)'
const focusBorder = `light-dark(color-mix(in oklab, ${colors.foreground}, transparent 35%), color-mix(in oklab, ${colors.foreground}, transparent 30%))`
const focusShadow = '0 1px 3px light-dark(rgb(0 0 0 / 0.12), rgb(0 0 0 / 0.7))'

const s = stylex.create({
	card: {
		position: 'relative',
		display: 'flex',
		flexDirection: 'column',
		flexGrow: 1,
		minWidth: 0,
		borderWidth: 1,
		borderStyle: 'solid',
		// FF's .bento-card-border (app/globals.css): a lighter hairline in dark,
		// a 1px drop shadow, both stronger under the pointer and stronger still
		// while focus is inside the card.
		borderColor: {
			default: `light-dark(${colors.border}, color-mix(in oklab, ${colors.border}, transparent 40%))`,
			':hover': {
				default: null,
				[canHover]: `light-dark(color-mix(in oklab, ${colors.foreground}, transparent 80%), ${colors.border})`,
			},
			// Gated like :hover, so it outranks it (StyleX: @media adds 200).
			':focus-within': {
				default: focusBorder,
				[canHover]: focusBorder,
			},
		},
		boxShadow: {
			default: '0 1px 2px light-dark(rgb(0 0 0 / 0.04), rgb(0 0 0 / 0.4))',
			':hover': {
				default: null,
				[canHover]: '0 1px 2px light-dark(rgb(0 0 0 / 0.08), rgb(0 0 0 / 0.6))',
			},
			':focus-within': { default: focusShadow, [canHover]: focusShadow },
		},
		transitionProperty: 'box-shadow, border-color',
		transitionDuration: '80ms',
		// FF's card is rounded-xl under rounded and pill and 1px under sharp
		// (app/components/bento-card.tsx): the menu surfaces' ladder.
		borderRadius: shape.menuContainer,
		// clip, not hidden: hidden makes the card a scroll container, which
		// would capture the reveal's view() timeline of the content inside.
		overflow: 'clip',
		backgroundColor: colors.background,
	},
	stage: {
		flexGrow: 1,
		minHeight: 0,
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		alignContent: 'center',
		justifyContent: 'center',
		gap: 12,
		paddingInline: 24,
		paddingBlock: 64,
	},
	footer: {
		flexShrink: 0,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: `color-mix(in oklab, ${colors.border} 40%, transparent)`,
	},
	label: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		paddingInline: 16,
		paddingBlock: 12,
		color: colors.mutedForeground,
		fontSize: size.body,
		lineHeight: size.bodyLine,
		fontVariationSettings: font.normal,
		textDecoration: 'none',
	},
	// The link spans the whole footer row, so its hover fill runs edge to edge.
	// FF's link rounds its bottom corners with the card's, so the hover fill
	// stays inside them.
	link: {
		borderBottomLeftRadius: shape.menuContainer,
		borderBottomRightRadius: shape.menuContainer,
		outline: 'none',
		transitionProperty: 'background-color, color',
		transitionDuration: '80ms',
		backgroundColor: {
			default: null,
			':hover': { default: null, [canHover]: colors.hover },
		},
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
			':focus-visible': colors.foreground,
		},
		boxShadow: {
			default: null,
			':focus-visible': `inset 0 0 0 1px ${brand.focusRing}`,
		},
	},
})

/**
 * One tile of the home bento, after FF's BentoCard: the live component on a
 * stage, its name in the footer linking to its page.
 */
export function BentoCard(props: {
	name: string
	/** The doc page; a tile without one shows its name unlinked. */
	href?: string
	/** StyleX overrides on the stage (a tall preview spends less on padding). */
	stage?: stylex.StyleXStyles
	children: JSX.Element
}) {
	return (
		<div {...stylex.attrs(s.card)}>
			<div {...stylex.attrs(s.stage, props.stage)}>{props.children}</div>
			<div {...stylex.attrs(s.footer)}>
				<Show
					when={props.href}
					fallback={<div {...stylex.attrs(s.label)}>{props.name}</div>}
				>
					{(href) => (
						<a
							href={href()}
							link
							aria-label={`View ${props.name} documentation`}
							{...stylex.attrs(s.label, s.link)}
						>
							{props.name}
						</a>
					)}
				</Show>
			</div>
		</div>
	)
}
