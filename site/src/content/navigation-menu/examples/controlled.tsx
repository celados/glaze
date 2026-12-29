import {
	createNavigationMenuController,
	NavigationMenu,
	NavigationMenuContent,
	NavigationMenuItem,
	NavigationMenuLink,
	NavigationMenuList,
	NavigationMenuTrigger,
	NavigationMenuViewport,
} from '@celados/glaze/navigation-menu'
import { button } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 16,
	},
})

export default function NavigationMenuControlled() {
	const menu = createNavigationMenuController()
	const [open, setOpen] = createSignal<string | null>(null)
	return (
		<div {...stylex.attrs(s.column)}>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => menu.setValue('docs')}
			>
				Open docs ({open() ?? 'closed'})
			</button>
			<NavigationMenu
				aria-label="Site"
				controller={menu}
				value={open()}
				onValueChange={setOpen}
			>
				<NavigationMenuList>
					<NavigationMenuItem value="docs">
						<NavigationMenuTrigger label="Docs" />
						<NavigationMenuContent>
							<NavigationMenuLink href="/docs" label="Introduction" />
							<NavigationMenuLink href="/docs/credits" label="Credits" />
						</NavigationMenuContent>
					</NavigationMenuItem>
					<NavigationMenuItem value="blog">
						<NavigationMenuLink href="/storybook/" label="Storybook" />
					</NavigationMenuItem>
				</NavigationMenuList>
				<NavigationMenuViewport />
			</NavigationMenu>
		</div>
	)
}
