import { button } from '@celados/glaze/stylex/button'
import { toSolid } from '@celados/glaze/stylex/compose'
import { input } from '@celados/glaze/stylex/input'
import { popoverStyle, popoverStyleList } from '@celados/glaze/stylex/popover'
import { scrollAreaStyle } from '@celados/glaze/stylex/scroll-area'
import * as stylex from '@stylexjs/stylex'
import {
	Popover,
	PopoverClose,
	PopoverContent,
	PopoverDescription,
	PopoverTitle,
	PopoverTrigger,
} from '@ui-sdk/solid/popover'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaThumb,
	ScrollAreaViewport,
} from '@ui-sdk/solid/scroll-area'
import { createUniqueId } from 'solid-js'

import {
	Popover as GlazePopover,
	PopoverClose as GlazePopoverClose,
	PopoverContent as GlazePopoverContent,
	PopoverDescription as GlazePopoverDescription,
	PopoverTitle as GlazePopoverTitle,
	PopoverTrigger as GlazePopoverTrigger,
} from '../../src/components/popover'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": a popover built the way an app builds its own,
// from the public layers only (docs/ui-sdk-migration/utilisation-layer.md):
// UI SDK's parts (`primitives/popover`, `primitives/scroll-area`) and the look
// (`stylex/popover` composed with `stylex/scroll-area` on the body's scrolling
// parts, with `stylex/button` and `stylex/input` for what goes in it),
// imported through the package subpaths. The enter and exit are CSS on
// UI SDK's presence attributes, so no motion module is needed. The pre-bound
// `Popover` sits beside it; tests/storybook/popover.spec.ts checks that both
// behave alike (roles, names, open state, focus and dismissal).

const s = stylex.create({
	row: { display: 'flex', gap: size.gap, padding: 16 },
	actions: { display: 'flex', justifyContent: 'flex-end', gap: 4 },
})

const link = 'https://glaze.dev/f/3k9'

function ComposedPopover(props: { name: string }) {
	const po = popoverStyle()
	const body = popoverStyleList()
	const sa = scrollAreaStyle()
	const title = createUniqueId()
	return (
		<Popover>
			<PopoverTrigger
				render={(trigger) => (
					<button {...trigger} {...button({ variant: 'secondary' })}>
						{props.name}
					</button>
				)}
			/>
			<PopoverContent sideOffset={6} align="start" {...po.content()}>
				<ScrollArea {...sa.root(body.scroll)}>
					<ScrollAreaViewport
						{...sa.viewport(body.viewport)}
						role="region"
						aria-labelledby={title}
					>
						<ScrollAreaContent {...sa.content(body.body)}>
							<PopoverTitle id={title} {...po.title()}>
								{props.name} share
							</PopoverTitle>
							<PopoverDescription {...po.description()}>
								Anyone with the link can view it.
							</PopoverDescription>
							<input aria-label="Link" value={link} readonly {...input()} />
							<div {...toSolid(stylex.props(s.actions))}>
								<PopoverClose
									render={(close) => (
										<button
											{...close}
											{...button({ variant: 'ghost', size: 'compact' })}
										>
											Cancel
										</button>
									)}
								/>
							</div>
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar {...sa.scrollbar()}>
						<ScrollAreaThumb {...sa.thumb()} />
					</ScrollAreaScrollbar>
				</ScrollArea>
			</PopoverContent>
		</Popover>
	)
}

function PreBoundPopover(props: { name: string }) {
	return (
		<GlazePopover>
			<GlazePopoverTrigger
				render={(trigger) => (
					<button {...trigger} {...button({ variant: 'secondary' })}>
						{props.name}
					</button>
				)}
			/>
			<GlazePopoverContent align="start">
				<GlazePopoverTitle>{props.name} share</GlazePopoverTitle>
				<GlazePopoverDescription>
					Anyone with the link can view it.
				</GlazePopoverDescription>
				<input aria-label="Link" value={link} readonly {...input()} />
				<div {...toSolid(stylex.props(s.actions))}>
					<GlazePopoverClose
						render={(close) => (
							<button
								{...close}
								{...button({ variant: 'ghost', size: 'compact' })}
							>
								Cancel
							</button>
						)}
					/>
				</div>
			</GlazePopoverContent>
		</GlazePopover>
	)
}

export function PopoverComposed() {
	return (
		<div {...toSolid(stylex.props(s.row))}>
			<ComposedPopover name="Composed" />
			<PreBoundPopover name="Pre-bound" />
		</div>
	)
}
