import { toSolid } from '@celados/glaze/stylex/compose'
import {
	hoverCardStyle,
	hoverCardStyleList,
} from '@celados/glaze/stylex/hover-card'
import { scrollAreaStyle } from '@celados/glaze/stylex/scroll-area'
import * as stylex from '@stylexjs/stylex'
import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from '@ui-sdk/solid/hover-card'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaThumb,
	ScrollAreaViewport,
} from '@ui-sdk/solid/scroll-area'

import {
	HoverCard as GlazeHoverCard,
	HoverCardContent as GlazeHoverCardContent,
	HoverCardTrigger as GlazeHoverCardTrigger,
} from '../../src/components/hover-card'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": a hover card from the public layers only, UI
// SDK's parts (`primitives/hover-card`) and the look (`stylex/hover-card`),
// beside the pre-bound one. tests/storybook/hover-card.spec.ts checks that
// both behave alike.

const s = stylex.create({
	row: { display: 'flex', gap: 48, padding: 16 },
	text: { margin: 0, fontSize: size.text },
})

export function HoverCardComposed() {
	const look = hoverCardStyle()
	const body = hoverCardStyleList()
	const sa = scrollAreaStyle()
	return (
		<div {...toSolid(stylex.props(s.row))}>
			<HoverCard>
				<HoverCardTrigger href="#composed">Composed</HoverCardTrigger>
				<HoverCardContent sideOffset={6} {...look.content()}>
					<ScrollArea {...sa.root(body.scroll)}>
						<ScrollAreaViewport {...sa.viewport(body.viewport)}>
							<ScrollAreaContent {...sa.content(body.body)}>
								<p {...toSolid(stylex.props(s.text))}>Composed preview</p>
							</ScrollAreaContent>
						</ScrollAreaViewport>
						<ScrollAreaScrollbar {...sa.scrollbar()}>
							<ScrollAreaThumb {...sa.thumb()} />
						</ScrollAreaScrollbar>
					</ScrollArea>
				</HoverCardContent>
			</HoverCard>
			<GlazeHoverCard>
				<GlazeHoverCardTrigger href="#pre-bound">
					Pre-bound
				</GlazeHoverCardTrigger>
				<GlazeHoverCardContent>
					<p {...toSolid(stylex.props(s.text))}>Pre-bound preview</p>
				</GlazeHoverCardContent>
			</GlazeHoverCard>
		</div>
	)
}
