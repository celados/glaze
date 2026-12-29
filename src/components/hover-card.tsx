import type { StyleXStyles } from '@stylexjs/stylex'

import * as Sdk from '@ui-sdk/solid/hover-card'
import { omit, type ComponentProps } from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { HoverCardStyleOptions } from '../stylex/hover-card'

import { withStyleX } from '../stylex/compose'
import { hoverCardStyle, hoverCardStyleList } from '../stylex/hover-card'
import { surfaceLevel } from '../stylex/surface'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from './scroll-area'
import { SurfaceContent, useSurface } from './surface'

// The Fluid hover card on UI SDK's HoverCard
// (docs/ui-sdk-migration/components/hover-card.md): a preview of where a link
// goes, for someone who rests on it. UI SDK owns the link trigger, the delays
// (pointer and keyboard focus), the safe path into the card, dismissal (Escape,
// leaving, focus out), placement and presence. Glaze adds the look: the raised
// panel two levels above the page and the anchored popup motion, in CSS; a
// preview taller than the room scrolls in Glaze's ScrollArea, as Popover's
// body. Built from public layers only: `primitives/hover-card`,
// `stylex/hover-card` and the ScrollArea and surface components.

export {
	createHoverCardController,
	type HoverCardContentState,
	type HoverCardController,
	type HoverCardOpenChangeReason,
	type HoverCardPayloadChangeReason,
	type HoverCardTriggerState,
} from '@ui-sdk/solid/hover-card'

export type HoverCardProps = ComponentProps<typeof Sdk.HoverCard>

/**
 * UI SDK's `HoverCard`, unchanged: `open` / `defaultOpen` / `onOpenChange(open,
 * details)`, `delay` (600ms) and `closeDelay` (300ms), `disabled`, and
 * `controller` (`createHoverCardController()`) for one card shared by many
 * links.
 */
export function HoverCard(props: HoverCardProps) {
	return <Sdk.HoverCard {...props} />
}

export type HoverCardTriggerProps = ComponentProps<typeof Sdk.HoverCardTrigger>

/**
 * The link the card previews: an `<a>`, so give it an `href`; pressing it
 * follows the link. A trigger outside the card connects with `controller` and
 * may carry a `payload`.
 */
export function HoverCardTrigger(props: HoverCardTriggerProps) {
	return <Sdk.HoverCardTrigger {...props} />
}

type HoverCardContentOwn = {
	/**
	 * Styles for the padded, scrolling body inside the card (padding, gap,
	 * layout). `styles` applies to the card itself: width, surface, radius.
	 */
	contentStyles?: StyleArg
	/** Pins the card to one density step; omitted, it follows the size theme. */
	size?: HoverCardStyleOptions['size']
	/**
	 * Styles for the card (width, surface, radius); dynamic recipes work (give
	 * `style` as an object or a function returning one).
	 */
	styles?: StyleArg
}

/**
 * UI SDK's content props verbatim (placement `side` / `align` / `sideOffset` /
 * `alignOffset` / `collisionPadding` / `anchor`, `container`, `keepMounted`,
 * `render`, every native attribute and handler), plus Glaze's style props.
 */
export type HoverCardContentProps<Payload = unknown> = Omit<
	ComponentProps<typeof Sdk.HoverCardContent<Payload>>,
	keyof HoverCardContentOwn
> &
	HoverCardContentOwn

const defaultSideOffset = 6

/**
 * The card: a raised panel two levels above the surface it opens on, with the
 * level-3 shadow, at most 320px wide and the room beside the link, unfolding
 * from the link on the moderate spring. Its 12px-inset body scrolls inside it
 * in Glaze's ScrollArea when the preview is taller than the room. `sideOffset` defaults to 6px;
 * `children` may be a function of the content state (its `payload`).
 */
export function HoverCardContent<Payload = unknown>(
	props: HoverCardContentProps<Payload>,
) {
	const rest = omit(
		props,
		'contentStyles',
		'size',
		'styles',
		'class',
		'style',
		'children',
		'sideOffset',
	)
	const level = surfaceLevel(useSurface() + 2)
	const list = () => hoverCardStyleList({ size: props.size, level })
	return (
		<Sdk.HoverCardContent<Payload>
			{...rest}
			sideOffset={props.sideOffset ?? defaultSideOffset}
			{...withStyleX(
				() => hoverCardStyle({ size: props.size, level }).content(props.styles),
				props,
			)}
		>
			{(state: Sdk.HoverCardContentState<Payload>) => (
				<ScrollArea styles={list().scroll}>
					<ScrollAreaViewport styles={list().viewport}>
						<ScrollAreaContent
							styles={[...list().body, props.contentStyles] as StyleXStyles}
						>
							<SurfaceContent level={level} state={state}>
								{props.children}
							</SurfaceContent>
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar />
				</ScrollArea>
			)}
		</Sdk.HoverCardContent>
	)
}
