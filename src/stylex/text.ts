import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg } from './compose'

import { textRoles, textTones, textWeights } from '../styles/text.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'

// `text()`: the type system of skills/glaze/references/system.md as one style
// function.

/**
 * What the text is for. Each role is a size and a whole-pixel line box that
 * steps down together in a compact region: display 28/34 (the page title),
 * heading 20/28 (a section of a long page), title 16/22 (a card, dialog or
 * panel title), subtitle 14/20 (a lead line, a chat bubble), body 13/20
 * (everything else), caption 12/16 (metadata, hints, timestamps).
 */
export type TextRole =
	| 'display'
	| 'heading'
	| 'title'
	| 'subtitle'
	| 'body'
	| 'caption'

/**
 * Two text colors and red for errors: `muted` is the secondary ink, never an
 * opacity step of the foreground. `inherit` keeps the parent's color (text on a
 * filled button or a colored badge).
 */
export type TextTone = 'default' | 'muted' | 'danger' | 'inherit'

/**
 * Three weights. `semibold` is for headings and selected items, `bold` only for
 * display. Each pairs `wght` with an optical size, so a label that turns
 * semibold keeps its width.
 */
export type TextWeight = 'normal' | 'semibold' | 'bold'

export type TextOptions = {
	/** Omitted, `body`. */
	role?: TextRole
	/** Omitted, `default`. */
	tone?: TextTone
	/**
	 * Omitted, the role's weight: `bold` for display, `semibold` for heading and
	 * title, `normal` for the rest.
	 */
	weight?: TextWeight
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
}

/**
 * One extra argument of `text()`: a StyleX style, or a theme whose class lands
 * on the element.
 */
export type TextStyle = StyleArg

const roleWeight: Record<TextRole, TextWeight> = {
	display: 'bold',
	heading: 'semibold',
	title: 'semibold',
	subtitle: 'normal',
	body: 'normal',
	caption: 'normal',
}

/**
 * The ordered StyleX styles, for composing this look with another on one
 * element (`textStyleList({ role: 'caption' })`). `text()` is this list through
 * `stylex.props`.
 */
export function textStyleList(
	options: TextOptions = {},
	extra: readonly TextStyle[] = [],
): StyleXStyles[] {
	const role = options.role ?? 'body'
	return [
		options.size ? sizeThemes[options.size] : null,
		textRoles.base,
		textRoles[role],
		textWeights[options.weight ?? roleWeight[role]],
		textTones[options.tone ?? 'default'],
		...extra,
	] as StyleXStyles[]
}

/**
 * A text role as spreadable attributes (`class`, `style`) for any element: `<h1
 * {...text({ role: 'display' })}>`, `<p {...text({ tone: 'muted' })}>`, `<time
 * {...text({ role: 'caption', tone: 'muted' })}>`. Pick the role by purpose,
 * not by the pixel size you want; the element keeps its semantics (an `h2` can
 * wear `title`). Extra StyleX styles compose after and win conflicts.
 */
export const text = (options?: TextOptions, ...styles: TextStyle[]) =>
	toSolid(stylex.props(textStyleList(options, styles)))
