import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import { BounceToc } from '../../patterns/effects/bounce-toc'
import { Dock, DockItem, DockSeparator } from '../../patterns/effects/dock'
import {
	IconGithub,
	IconCalendar,
	IconHome,
	IconMail,
	IconMusic,
	IconSettings,
	IconSparkles,
} from '../../src/components/icons'
import { navigationPreviewStyles as s } from './navigation-preview.stylex'
export function DockPreview() {
	const [active, setActive] = createSignal('home')
	const items = [
		{ id: 'home', icon: IconHome, label: 'Home' },
		{ id: 'mail', icon: IconMail, label: 'Mail' },
		{ id: 'calendar', icon: IconCalendar, label: 'Calendar' },
		{ id: 'music', icon: IconMusic, label: 'Music' },
		{ id: 'discover', icon: IconSparkles, label: 'Discover' },
	]
	return (
		<div {...stylex.props(s.center)}>
			<Dock>
				<For each={items}>
					{(item) => (
						<DockItem
							aria-label={item.label}
							active={active() === item.id}
							onClick={() => setActive(item.id)}
						>
							<item.icon {...stylex.props(s.icon)} />
						</DockItem>
					)}
				</For>
				<DockSeparator />
				<DockItem
					aria-label="Settings"
					active={active() === 'settings'}
					onClick={() => setActive('settings')}
				>
					<IconSettings {...stylex.props(s.icon)} />
				</DockItem>
				<DockItem aria-label="GitHub">
					<IconGithub {...stylex.props(s.icon)} />
				</DockItem>
			</Dock>
		</div>
	)
}
export function BounceTocPreview() {
	const [active, setActive] = createSignal('components')
	return (
		<div {...stylex.props(s.tocFrame)}>
			<BounceToc
				items={[
					'Overview',
					'Components',
					'Motion',
					'Templates',
					'Changelog',
				].map((label) => ({ id: label.toLowerCase(), label }))}
				value={active()}
				onValueChange={setActive}
				ariaLabel="Contents"
				class={stylex.props(s.toc).class}
				listClass={stylex.props(s.full).class}
				itemStyles={s.tocItem}
			/>
		</div>
	)
}
