import type { PendingCase } from '../pending-case'

import {
	NavigationMenu,
	NavigationMenuContent,
	NavigationMenuItem,
	NavigationMenuLink,
	NavigationMenuList,
	NavigationMenuTrigger,
} from '../../../src/components/navigation-menu'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx): `value` is the open item.
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'navigation-menu',
		resolved: 'a' as string | null,
		next: 'b' as string | null,
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<NavigationMenu aria-label="Pending menu" value={value()}>
						<NavigationMenuList>
							<NavigationMenuItem value="a">
								<NavigationMenuTrigger label="Alpha" />
								<NavigationMenuContent>
									<NavigationMenuLink href="#alpha" label="Alpha page" />
								</NavigationMenuContent>
							</NavigationMenuItem>
							<NavigationMenuItem value="b">
								<NavigationMenuTrigger label="Beta" />
								<NavigationMenuContent>
									<NavigationMenuLink href="#beta" label="Beta page" />
								</NavigationMenuContent>
							</NavigationMenuItem>
						</NavigationMenuList>
					</NavigationMenu>
				</div>
			)
		},
	}),
]
