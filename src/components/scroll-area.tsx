import * as Sdk from '@ui-sdk/solid/scroll-area'
import { omit, type ComponentProps } from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { ScrollAreaStyleOptions } from '../stylex/scroll-area'

import { withStyleX } from '../stylex/compose'
import { scrollAreaStyle } from '../stylex/scroll-area'

// Fluid Functionalism's scroll area on UI SDK's ScrollArea
// (docs/ui-sdk-migration/components/scroll-area.md). The browser scrolls the
// viewport; UI SDK hides the native scrollbar, sizes and moves the thumb,
// handles drags and track presses, and says when each scrollbar should show
// (`data-visible`, by `type`, with its one `scrollHideDelay`). Glaze adds the
// look: the hairline thumb that fades in with its track and widens under the
// pointer, all CSS on UI SDK's attributes. No JavaScript runs while
// scrolling. Built from public layers only: `primitives/scroll-area` and
// `stylex/scroll-area`.

export {
	createScrollAreaController,
	type ScrollAreaController,
	type ScrollAreaScrollbarState,
	type ScrollAreaScrollOptions,
	type ScrollAreaState,
	type ScrollAreaThumbState,
	type ScrollAreaType,
} from '@ui-sdk/solid/scroll-area'

const sa = scrollAreaStyle()

type Styles = {
	/**
	 * StyleX overrides, composed after Glaze's: a style, a theme, or a list (a
	 * `stylex/<name>` part's list, such as `selectStyleList().scrollViewport`).
	 */
	styles?: StyleArg
}

/**
 * UI SDK's `ScrollArea` props verbatim (docs: `@ui-sdk/solid`
 * `components/scroll-area.md`): `type` (when the scrollbars show; `hover` by
 * default), `scrollHideDelay`, `stickToEnd`, `controller`
 * (`createScrollAreaController()`), `render`, and the root `<div>`'s attributes
 * and handlers. Its `children` are the viewport, the scrollbars and the corner.
 * Give the root a size.
 */
export type ScrollAreaProps = Omit<
	ComponentProps<typeof Sdk.ScrollArea>,
	keyof Styles
> &
	Styles

/** The frame of a scrolling region: compose a viewport and scrollbars in it. */
export function ScrollArea(props: ScrollAreaProps) {
	return (
		<Sdk.ScrollArea
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => sa.root(props.styles), props)}
		/>
	)
}

type ScrollAreaViewportOwn = Styles & {
	/**
	 * Fades the content toward the edges that have more to scroll (FF's
	 * scroll fade): `vertical` the top and bottom, `horizontal` the start and
	 * end. The true start and end stay crisp until scrolled past. CSS only;
	 * browsers without scroll-driven animations show no fade.
	 */
	fade?: ScrollAreaStyleOptions['fade']
}

/**
 * UI SDK's `ScrollAreaViewport` props verbatim: the real scroller, the
 * `<div>`'s attributes and handlers (`role="region"` with a name makes it a
 * landmark). Holding nothing focusable, a viewport that scrolls is a tab stop
 * (UI SDK); name it then.
 */
export type ScrollAreaViewportProps = Omit<
	ComponentProps<typeof Sdk.ScrollAreaViewport>,
	keyof ScrollAreaViewportOwn
> &
	ScrollAreaViewportOwn

/**
 * The scroller; it fills the root and shows a focus ring when focused, and
 * with `fade` dissolves the content toward the edges with more to scroll.
 */
export function ScrollAreaViewport(props: ScrollAreaViewportProps) {
	return (
		<Sdk.ScrollAreaViewport
			{...omit(props, 'fade', 'styles', 'class', 'style')}
			{...withStyleX(
				() => scrollAreaStyle({ fade: props.fade }).viewport(props.styles),
				props,
			)}
		/>
	)
}

/**
 * UI SDK's `ScrollAreaContent` props verbatim: the region the app fills
 * (`children`, a value or a function of the scroll area's state).
 */
export type ScrollAreaContentProps = Omit<
	ComponentProps<typeof Sdk.ScrollAreaContent>,
	keyof Styles
> &
	Styles

/**
 * What scrolls. Without a horizontal scrollbar it takes the viewport's width
 * and wraps; with one, it grows as wide as its content (UI SDK).
 */
export function ScrollAreaContent(props: ScrollAreaContentProps) {
	return (
		<Sdk.ScrollAreaContent
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => sa.content(props.styles), props)}
		/>
	)
}

/**
 * UI SDK's `ScrollAreaScrollbar` props verbatim (`orientation`, `render`, the
 * `<div>`'s attributes and handlers). `children` is withheld: Glaze renders the
 * thumb.
 */
export type ScrollAreaScrollbarProps = Omit<
	ComponentProps<typeof Sdk.ScrollAreaScrollbar>,
	keyof Styles | 'children'
> &
	Styles

/**
 * The track and thumb of one axis (`orientation`, vertical by default). It
 * fades in while UI SDK says it should show (`data-visible`), and the thumb
 * widens and darkens while the pointer is over the track.
 */
export function ScrollAreaScrollbar(props: ScrollAreaScrollbarProps) {
	return (
		<Sdk.ScrollAreaScrollbar
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => sa.scrollbar(props.styles), props)}
		>
			<Sdk.ScrollAreaThumb {...sa.thumb()} />
		</Sdk.ScrollAreaScrollbar>
	)
}

/**
 * UI SDK's `ScrollAreaCorner` props verbatim: the square between two
 * scrollbars.
 */
export type ScrollAreaCornerProps = Omit<
	ComponentProps<typeof Sdk.ScrollAreaCorner>,
	keyof Styles
> &
	Styles

/** Fills the corner where a vertical and a horizontal scrollbar meet. */
export function ScrollAreaCorner(props: ScrollAreaCornerProps) {
	return (
		<Sdk.ScrollAreaCorner
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => sa.corner(props.styles), props)}
		/>
	)
}
