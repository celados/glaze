import * as stylex from '@stylexjs/stylex'

import { buttonVars as v } from './button-vars.stylex'
import { brand, colors } from './tokens.stylex'
import { toolbarMarker } from './toolbar.stylex'

// Toggle on UI SDK's Toggle (docs/ui-sdk-migration/dom-contract.md#toggle):
// FF's ghost Button (registry/radix/button.tsx, src/styles/button.stylex.ts)
// that holds a pressed look. The button recipe owns the box, the press effect
// and the focus ring; this re-points its paint variables (`buttonVars`) by
// UI SDK's `data-pressed`: pressed is FF's neutral selected tint (`colors.active`)
// under accent text (`brand.text`, the ink when
// unset). Hover and press only paint an unpressed toggle, so the states never
// overlap. In a Glaze Toolbar the toolbar's one fluid fill is the hover (FF
// toolbar.tsx, craft.md#toolbar): the toggle's own hover fill steps aside, and
// a pressed toggle keeps the active fill under foreground text.

const canHover = '@media (hover: hover) and (pointer: fine)'
const pressed = ':is([data-pressed])'
const hoverOff = ':is(:hover:not([data-pressed]))'
const activeOff = ':is(:active:not([data-pressed]))'
const pressedActive =
	':is([data-pressed]:active:not([aria-disabled=true],[aria-busy=true]))'
const vertical = ':is([data-orientation="vertical"])'

// Token reads stay inside functions called in `stylex.create`.
const tint = () => colors.active
const ink = () => stylex.firstThatWorks(brand.text, colors.foreground)
const secondaryBg = () => stylex.firstThatWorks(brand.softActive, colors.tint)
const secondaryRing = () =>
	stylex.firstThatWorks(brand.border, colors.borderStrong)

export const toggleStyles = stylex.create({
	/** The toggle (UI SDK's `<button aria-pressed>`), over the ghost button. */
	toggle: {
		[v.fg]: {
			default: colors.mutedForeground,
			[hoverOff]: { default: null, [canHover]: colors.foreground },
			[pressed]: {
				default: ink(),
				[stylex.when.ancestor(':is(*)', toolbarMarker)]: colors.foreground,
			},
		},
		[v.bg]: {
			default: 'transparent',
			[hoverOff]: {
				default: null,
				[canHover]: {
					default: colors.hover,
					[stylex.when.ancestor(':is(*)', toolbarMarker)]: 'transparent',
				},
			},
			[activeOff]: { default: colors.active, [canHover]: colors.active },
			[pressed]: tint(),
		},
		[v.ringColor]: {
			default: 'transparent',
			[hoverOff]: {
				default: null,
				[canHover]: {
					default: colors.hover,
					[stylex.when.ancestor(':is(*)', toolbarMarker)]: 'transparent',
				},
			},
			[activeOff]: { default: colors.active, [canHover]: colors.active },
			[pressed]: tint(),
		},
		// Toggles sit 2px apart in a group, so an outside `::after` touch target
		// would overlap the neighbour (touch.ts's premise). Busy spinner uses 0 too.
		'::after': { inset: 0 },
	},
	/**
	 * Secondary tile variant over the secondary button: neutral secondary tile at
	 * rest, holding the brand softActive tint, accent text and a 1px ring while
	 * pressed.
	 */
	secondary: {
		[v.fg]: {
			default: colors.foreground,
			[pressed]: ink(),
		},
		[v.bg]: {
			default: colors.tint,
			[hoverOff]: { default: null, [canHover]: colors.tintHover },
			[activeOff]: { default: colors.tint, [canHover]: colors.tint },
			[pressed]: secondaryBg(),
		},
		[v.ringColor]: {
			default: colors.tint,
			[hoverOff]: { default: null, [canHover]: colors.tintHover },
			[activeOff]: { default: colors.tint, [canHover]: colors.tint },
			[pressed]: secondaryRing(),
		},
		[v.inset]: {
			default: '0px',
			[pressedActive]: { default: '1px', [canHover]: '1px' },
		},
		'::after': { inset: 0 },
	},
	/**
	 * UI SDK's `ToggleIcon`: a box around the glyph, flipped with `mirror` right
	 * to left.
	 */
	icon: {
		display: 'inline-flex',
		flexShrink: 0,
		transform: {
			default: null,
			':is([dir="rtl"] [data-mirror])': 'scaleX(-1)',
		},
	},
	/** The label: one line, truncated. */
	label: {
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
	},
	/** UI SDK's `ToggleGroup`: the toggles in a row (a column, vertical). */
	group: {
		display: 'inline-flex',
		flexDirection: { default: 'row', [vertical]: 'column' },
		alignItems: { default: 'center', [vertical]: 'stretch' },
		gap: 2,
	},
	/** Secondary tiles sit slightly further apart so their borders read clearly. */
	groupSecondary: {
		gap: 4,
	},
})
