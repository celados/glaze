import * as stylex from '@stylexjs/stylex'

// The sidebar's relational markers and its one variable: StyleX accepts
// `defineMarker` / `defineVars` only in a `.stylex.ts` file.

/** `group/group-header`: hovering anywhere on a collapsible header row. */
export const headerMarker = stylex.defineMarker()

/** `peer`: the desktop shell, which the inset reads its variant and state from. */
export const shellMarker = stylex.defineMarker()

/** `group/peek-strip`: the collapsed edge strip. */
export const peekStripMarker = stylex.defineMarker()

/** `hover:after:...` of the rail: its hairline brightens under the pointer. */
export const railMarker = stylex.defineMarker()

/** The hover of a header action itself (its glyph's stroke cue). */
export const groupActionMarker = stylex.defineMarker()

/** The scroll hairlines hug the rows' 8px gutter on the inset rail. */
export const dividerVars = stylex.defineVars({ inset: '0px' })

/**
 * `group/menu-item` and `group/menu-sub-item`: one named group per row kind, so
 * a sub row never reacts to its parent's hover, and the reverse.
 */
export const itemMarker = stylex.defineMarker()

export const subItemMarker = stylex.defineMarker()

/** `peer/menu-button`: trailing actions follow the row's own button. */
export const menuButtonMarker = stylex.defineMarker()

/** The hover of an action itself (its glyph's stroke cue). */
export const menuActionMarker = stylex.defineMarker()
