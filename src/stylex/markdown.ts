import * as stylex from '@stylexjs/stylex'

import type { StyleArg } from './compose'

import {
	markdownFrameStyles as frame,
	markdownStyles as s,
} from '../styles/markdown.stylex'

export type MarkdownStyleOptions = {
	/**
	 * `compact` for dense surfaces (a chat widget, a side panel): 12px type
	 * instead of 13px, the same 1.7 leading and `em` gaps. `article` for
	 * long-form reading (articles, docs, changelogs): 16px type, 1.75 leading
	 * and a roomier block rhythm. Default: `default`.
	 */
	size?: 'default' | 'compact' | 'article'
}

/**
 * The ordered StyleX styles of the root, for composing this look with another
 * on one element. `markdown()` is this list through `stylex.props`, the app's
 * styles last.
 */
export function markdownStyleList(
	options: MarkdownStyleOptions = {},
): Record<'root', StyleArg[]> {
	if (options.size === 'compact') return { root: [s.root, s.compact] }
	if (options.size === 'article') return { root: [s.root, s.article] }
	return { root: [s.root] }
}

/**
 * The root of streamed Markdown as spreadable attributes: Glaze's tokens as the
 * `--md-*` properties `@celados/glaze/markdown.css` styles words' HTML with.
 * `<div {...markdown()} data-markdown="root">`. Extra StyleX styles compose
 * after the recipe and win conflicts.
 */
export const markdown = (
	options: MarkdownStyleOptions = {},
	...styles: StyleArg[]
) => stylex.props(...markdownStyleList(options).root, ...styles)

/**
 * The viewport style of the ScrollArea a code block scrolls in (the styled
 * Markdown's `MarkdownScrollFrame`): `markdown.css`'s 28rem cap, so a long
 * fence scrolls down as well as across. For a ScrollAreaViewport's `styles`.
 */
export const markdownCodeViewport = (): StyleArg => frame.codeViewport
