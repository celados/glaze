import * as stylex from '@stylexjs/stylex'

// Per-instance paint of the Fluid Button (FF's --btn-bg technique). The
// button sets these from its own :hover/:active state; its `::before` surface
// and its loading spinner (`::after`) read them, so state priority stays on one element and
// the surface only transitions the resulting background and box-shadow.
export const buttonVars = stylex.defineVars({
	/** Text and glyph color (also the loading spinner's). */
	fg: 'currentColor',
	/** The primary fill: `brand.primary`, else the ink. */
	primary: 'transparent',
	bg: 'transparent',
	ringColor: 'transparent',
	ring: '1px',
	inset: '0px',
	shadowDuration: '180ms',
	/** Opacity of the label, glyphs and key caps: 0 while the button is busy. */
	contentOpacity: '1',
	/**
	 * The loading spinner's arc length, animated per lap. A registered
	 * `<angle>` so the arcs grow and shrink smoothly; without `@property`
	 * support they step between the two lengths and still turn.
	 */
	arc: stylex.types.angle('14deg'),
})

/** Marks the button so its glyphs can follow the button's own :hover. */
export const buttonMarker = stylex.defineMarker()
