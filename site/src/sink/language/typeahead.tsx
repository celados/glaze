import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import {
	brand,
	colors,
	font,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { CURRENCIES, CurrencyItem, CurrencyList } from './currency-plan'
import { Hint, Kbd } from './shared'

const canHover = '@media (hover: hover) and (pointer: fine)'
const chosen = ':is([aria-selected="true"])'

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 10,
		width: '100%',
		maxWidth: 240,
	},
	// The list scrolls in a ScrollArea, which draws the box.
	listFrame: {
		height: 146,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	listViewport: { scrollPadding: 4 },
	list: { padding: 4 },
	item: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
		width: '100%',
		height: 30,
		paddingBlock: 0,
		paddingInline: 10,
		borderWidth: 0,
		borderRadius: shape.item,
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
			':focus-visible': `color-mix(in oklab, ${brand.accent} 14%, transparent)`,
		},
		color: colors.cardForeground,
		fontFamily: font.sans,
		fontSize: typography.fontSize4,
		fontVariationSettings: { default: font.normal, [chosen]: font.semibold },
		textAlign: 'start',
		cursor: 'default',
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineColor: brand.focusRing,
		outlineOffset: -2,
	},
	code: {
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		color: {
			default: colors.mutedForeground,
			':is([aria-selected="true"] *)': brand.accent,
		},
	},
})

/** Focus the list and type: letters jump to the matching currency. */
export default function Typeahead() {
	return (
		<div {...stylex.attrs(s.root)}>
			<ScrollArea styles={s.listFrame}>
				<ScrollAreaViewport styles={s.listViewport}>
					<ScrollAreaContent>
						<CurrencyList aria-label="Currencies" {...stylex.attrs(s.list)}>
							<For each={CURRENCIES}>
								{([name, code]) => (
									<CurrencyItem value={code} {...stylex.attrs(s.item)}>
										<span>{name}</span>
										<span aria-hidden="true" {...stylex.attrs(s.code)}>
											{code}
										</span>
									</CurrencyItem>
								)}
							</For>
						</CurrencyList>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
			<Hint>
				Focus the list, type <Kbd>S</Kbd>
				<Kbd>W</Kbd>
				<Kbd>I</Kbd>
			</Hint>
		</div>
	)
}
