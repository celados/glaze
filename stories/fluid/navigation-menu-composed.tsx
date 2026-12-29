import { IconChevronDown } from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'
import { toSolid } from '@celados/glaze/stylex/compose'
import {
	navigationMenuStyle,
	navigationMenuStyleList,
} from '@celados/glaze/stylex/navigation-menu'
import { scrollAreaStyle } from '@celados/glaze/stylex/scroll-area'
import * as stylex from '@stylexjs/stylex'
import {
	NavigationMenu,
	NavigationMenuContent,
	NavigationMenuIndicator,
	NavigationMenuItem,
	NavigationMenuLink,
	NavigationMenuList,
	NavigationMenuTrigger,
	NavigationMenuViewport,
} from '@ui-sdk/solid/navigation-menu'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaThumb,
	ScrollAreaViewport,
} from '@ui-sdk/solid/scroll-area'

import * as Glaze from '../../src/components/navigation-menu'

// "Composed from the layers": a navigation menu built the way an app builds
// its own, from the public layers only
// (docs/ui-sdk-migration/utilisation-layer.md): UI SDK's parts
// (`primitives/navigation-menu`) and the look (`stylex/navigation-menu`),
// through the package subpaths. The pre-bound one sits beside it;
// tests/storybook/navigation-menu.spec.ts checks that both behave alike.

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 160,
		minHeight: 400,
	},
})

function Composed() {
	const n = navigationMenuStyle()
	const panel = navigationMenuStyleList()
	const sa = scrollAreaStyle()
	return (
		<NavigationMenu aria-label="Composed" {...n.root()}>
			<NavigationMenuList
				{...n.list()}
				ref={motion((element: HTMLElement) =>
					attachFluidHover(element, {
						rows: ':scope > li > [data-slot="navigation-menu-trigger"], :scope > li > [data-slot="navigation-menu-link"]',
						axis: 'x',
						isItemDisabled: (row) =>
							row.getAttribute('aria-current') === 'page',
						highlight: n.highlight(),
					}),
				)}
			>
				<NavigationMenuItem value="docs" {...n.item()}>
					<NavigationMenuTrigger {...n.trigger()}>
						Docs
						<IconChevronDown aria-hidden="true" {...n.chevron()} />
					</NavigationMenuTrigger>
					<NavigationMenuContent {...n.content()}>
						<ScrollArea {...sa.root(panel.scroll)}>
							<ScrollAreaViewport {...sa.viewport(panel.scrollViewport)}>
								<ScrollAreaContent
									{...sa.content(panel.body)}
									ref={motion((element: HTMLElement) =>
										attachFluidHover(element, {
											rows: '[data-slot="navigation-menu-link"]',
											axis: 'xy',
											highlight: n.highlight(),
										}),
									)}
								>
									<NavigationMenuLink href="#composed-start" {...n.link()}>
										<span {...n.linkLabel()}>Start</span>
									</NavigationMenuLink>
								</ScrollAreaContent>
							</ScrollAreaViewport>
							<ScrollAreaScrollbar {...sa.scrollbar()}>
								<ScrollAreaThumb {...sa.thumb()} />
							</ScrollAreaScrollbar>
						</ScrollArea>
					</NavigationMenuContent>
				</NavigationMenuItem>
			</NavigationMenuList>
			<NavigationMenuViewport sideOffset={6} {...n.viewport()} />
			<NavigationMenuIndicator {...n.indicator()} />
		</NavigationMenu>
	)
}

function PreBound() {
	return (
		<Glaze.NavigationMenu aria-label="Pre-bound">
			<Glaze.NavigationMenuList>
				<Glaze.NavigationMenuItem value="docs">
					<Glaze.NavigationMenuTrigger label="Docs" />
					<Glaze.NavigationMenuContent>
						<Glaze.NavigationMenuLink href="#prebound-start" label="Start" />
					</Glaze.NavigationMenuContent>
				</Glaze.NavigationMenuItem>
			</Glaze.NavigationMenuList>
			<Glaze.NavigationMenuViewport />
		</Glaze.NavigationMenu>
	)
}

export function NavigationMenuComposed() {
	return (
		<div {...toSolid(stylex.props(s.column))}>
			<Composed />
			<PreBound />
		</div>
	)
}
