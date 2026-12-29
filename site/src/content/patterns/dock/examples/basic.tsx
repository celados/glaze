import {
	IconCalendar,
	IconGithub,
	IconHome,
	IconMail,
	IconMusic,
	IconSettings,
	IconSparkles,
} from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import { Dock, DockItem, DockSeparator } from '~/patterns/effects/dock'

const s = stylex.create({
	icon: { width: 20, height: 20 },
})

const items = [
	{ id: 'home', icon: IconHome, label: 'Home' },
	{ id: 'mail', icon: IconMail, label: 'Mail' },
	{ id: 'calendar', icon: IconCalendar, label: 'Calendar' },
	{ id: 'music', icon: IconMusic, label: 'Music' },
	{ id: 'discover', icon: IconSparkles, label: 'Discover' },
]

export default function DockBasic() {
	const [active, setActive] = createSignal('home')
	return (
		<Dock>
			<For each={items}>
				{(item) => (
					<DockItem
						aria-label={item.label}
						active={active() === item.id}
						onClick={() => setActive(item.id)}
					>
						<item.icon {...stylex.attrs(s.icon)} />
					</DockItem>
				)}
			</For>
			<DockSeparator />
			<DockItem
				aria-label="Settings"
				active={active() === 'settings'}
				onClick={() => setActive('settings')}
			>
				<IconSettings {...stylex.attrs(s.icon)} />
			</DockItem>
			<DockItem aria-label="GitHub">
				<IconGithub {...stylex.attrs(s.icon)} />
			</DockItem>
		</Dock>
	)
}
