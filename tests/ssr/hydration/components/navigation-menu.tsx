import { createSignal } from 'solid-js'

import {
	NavigationMenu,
	NavigationMenuContent,
	NavigationMenuItem,
	NavigationMenuLink,
	NavigationMenuList,
	NavigationMenuTrigger,
	NavigationMenuViewport,
} from '../../../../src/components/navigation-menu'

export const claim =
	'[data-slot="navigation-menu"], [data-slot="navigation-menu-trigger"]'

export function Fixture() {
	const [value, setValue] = createSignal<string | null>(null)
	return (
		<section data-testid="navigation-menus">
			<NavigationMenu
				aria-label="Site sections"
				value={value()}
				onValueChange={(next) => setValue(next)}
			>
				<NavigationMenuList>
					<NavigationMenuItem value="sections">
						<NavigationMenuTrigger label="Sections" />
						<NavigationMenuContent keepMounted>
							<NavigationMenuLink href="#section-one" label="Section one" />
						</NavigationMenuContent>
					</NavigationMenuItem>
					<NavigationMenuItem value="home">
						<NavigationMenuLink href="#home" label="Home link" current />
					</NavigationMenuItem>
				</NavigationMenuList>
				<NavigationMenuViewport />
			</NavigationMenu>
		</section>
	)
}
