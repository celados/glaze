import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { StyleArg } from './compose'

import { surfaceScope } from '../styles/elevation.stylex'
import { surfaceBg, surfaceShadow } from '../styles/surface.stylex'
import { toSolid } from './compose'

// The framework-neutral half of `surface()`: background and shadow of a raised
// part on FF's 8-step ladder (1 is the page).

export type SurfaceLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8

export type SurfaceOptions = {
	/** The part's own level on the ladder (1 is the page). Clamped to 1..8. */
	level: number
	/** The shadow's level; omitted, the same as `level`. */
	shadow?: number
	/**
	 * Also set the `layer` scope to `level`, so parts inside that read the
	 * surface they sit on (borders and fills relative to it) resolve against this
	 * one. Leave it off when the page already provides the scope.
	 */
	scope?: boolean
}

/** Clamps to the ladder: a deep stack keeps resolving to a real surface. */
export function surfaceLevel(level: number): SurfaceLevel {
	return Math.max(1, Math.min(8, Math.round(level))) as SurfaceLevel
}

/**
 * One extra argument of `surface()`: a StyleX style, or a theme whose class
 * lands on the element.
 */
export type SurfaceStyle = StyleArg

/**
 * The ordered StyleX styles of a raised part (scope, background, shadow, then
 * `extra`), for composing them with another part's look on one element.
 */
export function surfaceStyleList(
	options: SurfaceOptions,
	extra: readonly SurfaceStyle[] = [],
): StyleXStyles[] {
	const level = surfaceLevel(options.level)
	return [
		options.scope ? surfaceScope[level] : null,
		surfaceBg[`l${level}`],
		surfaceShadow[`l${surfaceLevel(options.shadow ?? options.level)}`],
		...extra,
	] as StyleXStyles[]
}

/**
 * Background and shadow of a raised part (FF's `surfaceClasses`) as spreadable
 * attributes (`class`, `style`) for any element: `<div {...surface({ level: 3
 * })}>`. Extra StyleX styles or themes compose after and win conflicts.
 */
export const surface = (options: SurfaceOptions, ...styles: SurfaceStyle[]) =>
	toSolid(stylex.props(surfaceStyleList(options, styles)))

/**
 * The `layer` theme for a part whose own surface is `level`: parts inside read
 * the surface they sit on from it. `surface({ level, scope: true })` applies it
 * with the background and shadow.
 */
export const surfaceScopeTheme = (level: number) =>
	surfaceScope[surfaceLevel(level)]
