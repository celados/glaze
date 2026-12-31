import * as stylex from '@stylexjs/stylex'

import { brand, colors, font, shape, size } from './tokens.stylex'

/**
 * Glaze's tokens as the `--md-*` properties `markdown.css` reads: the
 * elements are words' HTML, styled by that stylesheet, so the root only
 * hands it values.
 *
 * Markdown is prose, so its leading is a reading ratio, not a UI role's line
 * box: unitless 1.7 at `default` and `compact` (compact shrinks the type, not
 * the leading), and 1.75 at `article` (16px long-form prose with roomier block,
 * list, heading and rule rhythm). These ratios suit Latin and CJK alike, and a
 * reply's language is rarely the page's (an English page, a Chinese reply) nor
 * known to the caller, so there is no `:lang()` switch to get wrong. Gaps are
 * in `em` and scale with the size: a paragraph gap reads clearly above the
 * leading between lines, a list item gap clearly above nothing.
 */
export const markdownStyles = stylex.create({
	root: {
		'--md-ink': colors.foreground,
		'--md-muted': colors.mutedForeground,
		'--md-link': brand.text,
		'--md-border': colors.border,
		'--md-ring': colors.ring,
		'--md-code-bg': colors.muted,
		'--md-pre-bg': `color-mix(in oklab, ${colors.muted} 45%, transparent)`,
		'--md-mono': font.mono,
		'--md-heading-axes': font.semibold,
		'--md-strong-axes': font.semibold,
		'--md-code-radius': shape.mark,
		'--md-block-radius': shape.container,
		'--md-font-size': size.body,
		'--md-line-height': '1.7',
		'--md-block-gap': '0.9em',
		'--md-item-gap': '0.4em',
		'--md-heading-gap': '1.4em',
		'--md-hr-gap': '1.5em',
		fontFamily: font.sans,
	},
	compact: {
		'--md-font-size': size.caption,
	},
	article: {
		'--md-font-size': size.title,
		'--md-line-height': '1.75',
		'--md-block-gap': '1.25em',
		'--md-item-gap': '0.5em',
		'--md-heading-gap': '1.8em',
		'--md-hr-gap': '2em',
	},
})

/**
 * The frame a wide block scrolls in (the styled Markdown's `scrollFrame`, a
 * ScrollArea): code keeps `markdown.css`'s 28rem cap on the viewport, so a
 * long fence scrolls down as well as across.
 */
export const markdownFrameStyles = stylex.create({
	codeViewport: { maxHeight: '28rem' },
})
