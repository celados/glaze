import { createSignal } from 'solid-js'

import { IconHome, IconSettings } from '../../../../src/components/icons'
import { NavItem, NavMenu } from '../../../../src/components/nav-menu'

export const claim = '[data-testid="nav-menus"] nav a'

export function Fixture() {
	const [slug, setSlug] = createSignal('/overview')
	const [updated, setUpdated] = createSignal(false)
	const dot = () => '#2563eb'
	return (
		<section data-testid="nav-menus">
			<NavMenu activeSlug={slug()} aria-label="Docs navigation">
				<NavItem label="Overview" href="/overview" index={0} icon={IconHome} />
				<NavItem
					label="Settings"
					href="/settings"
					index={1}
					icon={IconSettings}
					isNew={!updated()}
					isUpdated={updated()}
					dotColor={updated() ? undefined : dot()}
				/>
			</NavMenu>
			<button
				type="button"
				onClick={() => {
					setSlug('/settings')
					setUpdated(true)
				}}
			>
				Open settings route
			</button>
		</section>
	)
}
