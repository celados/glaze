import * as stylex from '@stylexjs/stylex'

// One status color per banner (FF `--banner-tone`), and the fill behind the text
// (`--banner-fill`). The tone drives the glyph and, in high contrast, the wash.
export const bannerVars = stylex.defineVars({
	tone: 'currentColor',
	fill: 'transparent',
})
