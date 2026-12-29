import type { JSX } from '@solidjs/web'
import type { Component } from 'solid-js'

// `@celados/glaze/primitives/icon`: the glyph contract every Glaze component
// that takes an `icon` accepts. A type only: no StyleX, no markup.

/**
 * The glyph contract of the foundation components (FF IconComponentProps).
 * Components pass a size and stroke width and animate `stroke-width` through
 * `class`, so the icon must forward both to its `<svg>` and keep stroke
 * attributes on the `<svg>` itself (Lucide markup, Sigil 0.5+ output). Glyphs
 * that pin stroke-width on an inner element render, but lose the hover stroke
 * cue. `style` is an object when it comes from a style function
 * (`stylex.props`), or CSS text.
 */
export type IconComponentProps = {
	size?: number
	strokeWidth?: number
	class?: string
	style?: JSX.CSSProperties | string
}
export type IconComponent = Component<IconComponentProps>
