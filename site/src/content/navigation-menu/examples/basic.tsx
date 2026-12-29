import {
	IconBookOpen,
	IconComponents,
	IconRocket,
	IconSwatchBook,
} from '@celados/glaze/icons'
import {
	NavigationMenu,
	NavigationMenuContent,
	NavigationMenuItem,
	NavigationMenuLink,
	NavigationMenuList,
	NavigationMenuTrigger,
	NavigationMenuViewport,
} from '@celados/glaze/navigation-menu'
import { For } from 'solid-js'

const guides = [
	{
		href: '/docs',
		label: 'Introduction',
		description: 'What Glaze is.',
		icon: IconBookOpen,
	},
	{
		href: '/docs/switch',
		label: 'First component',
		description: 'A page to start from.',
		icon: IconRocket,
	},
	{
		href: '/docs/credits',
		label: 'Credits',
		description: 'Where the design comes from.',
		icon: IconSwatchBook,
	},
]
const components = [
	'Command',
	'Menu',
	'Pagination',
	'Tabs',
	'Tree',
	'Waterfall',
]

export default function NavigationMenuBasic() {
	return (
		<NavigationMenu aria-label="Main">
			<NavigationMenuList>
				<NavigationMenuItem value="guides">
					<NavigationMenuTrigger label="Guides" />
					<NavigationMenuContent>
						<For each={guides}>
							{(page) => (
								<NavigationMenuLink
									href={page.href}
									label={page.label}
									description={page.description}
									icon={page.icon}
								/>
							)}
						</For>
					</NavigationMenuContent>
				</NavigationMenuItem>
				<NavigationMenuItem value="components">
					<NavigationMenuTrigger label="Components" />
					<NavigationMenuContent columns>
						<For each={components}>
							{(name) => (
								<NavigationMenuLink
									href={`/docs/${name.toLowerCase()}`}
									label={name}
									icon={IconComponents}
								/>
							)}
						</For>
					</NavigationMenuContent>
				</NavigationMenuItem>
				<NavigationMenuItem value="blog">
					<NavigationMenuLink href="/storybook/" label="Storybook" />
				</NavigationMenuItem>
			</NavigationMenuList>
			<NavigationMenuViewport />
		</NavigationMenu>
	)
}
