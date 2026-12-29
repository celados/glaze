import { IconBell, IconFolder, IconHome, IconInbox } from '@celados/glaze/icons'
import { NavItem, NavMenu } from '@celados/glaze/nav-menu'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

const s = stylex.create({
	frame: { width: 240 },
})

const links = [
	{ href: '/overview', label: 'Overview', icon: IconHome },
	{ href: '/inbox', label: 'Inbox', icon: IconInbox },
	{ href: '/projects', label: 'Projects', icon: IconFolder },
	{ href: '/alerts', label: 'Alerts', icon: IconBell },
]

export default function NavMenuBasic() {
	// The app's router owns the current route; this demo keeps it in a signal.
	const [route, setRoute] = createSignal('/inbox')
	return (
		<div {...stylex.props(s.frame)}>
			<NavMenu activeSlug={route()} aria-label="Primary">
				<For each={links}>
					{(link, index) => (
						<NavItem
							index={index()}
							href={link.href}
							label={link.label}
							icon={link.icon}
							onClick={(event: MouseEvent) => {
								event.preventDefault()
								setRoute(link.href)
							}}
						/>
					)}
				</For>
			</NavMenu>
		</div>
	)
}
