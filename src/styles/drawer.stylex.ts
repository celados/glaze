import * as stylex from '@stylexjs/stylex'

import { brand, colors, font, shape, size } from './tokens.stylex'

// The Fluid drawer on UI SDK's Drawer (docs/ui-sdk-migration/components/drawer.md):
// a sheet from an edge of the screen. UI SDK positions the content inside a
// full-screen viewport of its own, moves it with `translate` (dragging, snap
// points, the enter and exit, reduced motion) and drives the backdrop's
// opacity; Glaze gives the sheet its size, surface and corners, the backdrop
// its color, and the handle its grip. Nothing here sets `translate`,
// `transition` or the backdrop's `opacity`, nor any `--drawer-*` variable.

const bottom = ':is([data-side="bottom"])'
const top = ':is([data-side="top"])'
const left = ':is([data-side="left"])'
const right = ':is([data-side="right"])'
const inline = ':is([data-side="left"], [data-side="right"])'
const forced = '@media (forced-colors: active)'

export const drawerStyles = stylex.create({
	// UI SDK renders the backdrop as a `popover="manual"` element with no
	// geometry; it covers the viewport, and UI SDK fades it with the sheet.
	backdrop: {
		// The whole window: a modal's scroll lock keeps the scrollbar's gutter,
		// which `inset: 0` would leave uncovered.
		position: 'fixed',
		top: 0,
		left: 0,
		width: '100vw',
		height: '100dvh',
		margin: 0,
		padding: 0,
		borderWidth: 0,
		backgroundColor: colors.scrim,
	},
	sheet: {
		boxSizing: 'border-box',
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		minWidth: 0,
		minHeight: 0,
		padding: 24,
		paddingTop: { default: 24, [bottom]: 8 },
		paddingBottom: {
			default: 24,
			[bottom]: 'calc(24px + env(safe-area-inset-bottom, 0px))',
		},
		width: {
			default: null,
			[inline]: `min(${size.dialogSm}, calc(100vw - 48px))`,
		},
		height: { default: null, [inline]: '100%' },
		maxHeight: {
			default: 'calc(var(--visual-viewport-height, 100dvh) - 48px)',
			[inline]: 'none',
		},
		// `clip`, never `hidden`: `overflow: hidden` creates a scroll container,
		// which combined with UI SDK's `overscroll-behavior: contain` on the sheet
		// breaks scroll-chaining to the outer viewport in the mobile `scroll-snap`
		// driver.
		overflow: 'clip',
		borderWidth: { default: 0, [forced]: 1 },
		borderStyle: 'solid',
		borderColor: { default: 'transparent', [forced]: 'CanvasText' },
		// The edge away from the screen's is rounded.
		borderTopLeftRadius: {
			default: 0,
			[bottom]: shape.sheet,
			[right]: shape.sheet,
		},
		borderTopRightRadius: {
			default: 0,
			[bottom]: shape.sheet,
			[left]: shape.sheet,
		},
		borderBottomLeftRadius: {
			default: 0,
			[top]: shape.sheet,
			[right]: shape.sheet,
		},
		borderBottomRightRadius: {
			default: 0,
			[top]: shape.sheet,
			[left]: shape.sheet,
		},
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: colors.foreground,
		textAlign: 'start',
		whiteSpace: 'normal',
		letterSpacing: 'normal',
		textTransform: 'none',
		fontStyle: 'normal',
		fontWeight: 'normal',
		fontVariationSettings: font.normal,
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the sheet takes programmatic focus only (a touch open, `initialFocus="content"`)
		outline: 'none',
	},
	// FF's grip: a 36×4 pill, centered, in a 24px-tall press target. UI SDK's
	// handle is a button: a press steps to the next snap point.
	handle: {
		alignSelf: 'center',
		flexShrink: 0,
		boxSizing: 'border-box',
		width: 48,
		height: 24,
		marginBottom: -8,
		padding: 0,
		borderWidth: 0,
		borderRadius: shape.round,
		backgroundColor: 'transparent',
		cursor: 'grab',
		// Leave `touch-action` to UI SDK: it sets `pan-y` for the mobile
		// `scroll-snap` driver and `none` for the `pointer` driver.
		// The pill, drawn behind the press target's centre.
		backgroundImage: `linear-gradient(${colors.borderStrong}, ${colors.borderStrong})`,
		backgroundSize: '36px 4px',
		backgroundRepeat: 'no-repeat',
		backgroundPosition: 'center',
		outline: {
			default: 'none',
			':focus-visible': `2px solid ${brand.focusRing}`,
			[forced]: { default: null, ':focus-visible': '2px solid Highlight' },
		},
		outlineOffset: 2,
	},
	title: {
		margin: 0,
		fontSize: size.title,
		lineHeight: size.titleLine,
		fontWeight: 'inherit',
		color: colors.foreground,
		fontVariationSettings: font.semibold,
	},
	description: {
		margin: 0,
		marginTop: -12,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: colors.mutedForeground,
		textWrap: 'pretty',
	},
})
