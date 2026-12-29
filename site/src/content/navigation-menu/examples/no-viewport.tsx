import {
	NavigationMenu,
	NavigationMenuContent,
	NavigationMenuItem,
	NavigationMenuLink,
	NavigationMenuList,
	NavigationMenuTrigger,
} from '@celados/glaze/navigation-menu'

export default function NavigationMenuNoViewport() {
	return (
		<NavigationMenu aria-label="Components">
			<NavigationMenuList>
				<NavigationMenuItem value="navigation">
					<NavigationMenuTrigger label="Navigation" />
					<NavigationMenuContent>
						<NavigationMenuLink href="/docs/tabs" label="Tabs" />
						<NavigationMenuLink href="/docs/tree" label="Tree" />
						<NavigationMenuLink href="/docs/pagination" label="Pagination" />
					</NavigationMenuContent>
				</NavigationMenuItem>
				<NavigationMenuItem value="menus">
					<NavigationMenuTrigger label="Menus" />
					<NavigationMenuContent>
						<NavigationMenuLink href="/docs/menu" label="Menu" />
						<NavigationMenuLink href="/docs/menubar" label="Menubar" />
					</NavigationMenuContent>
				</NavigationMenuItem>
			</NavigationMenuList>
		</NavigationMenu>
	)
}
