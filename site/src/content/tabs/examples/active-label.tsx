import {
	IconClock,
	IconSquareLibrary,
	IconStar,
	IconUsers,
} from '@celados/glaze/icons'
import { Tabs, TabsList, TabsPanel, TabsTab } from '@celados/glaze/tabs'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 16, width: '100%' },
	panel: {
		margin: 0,
		paddingInline: 12,
		fontSize: size.text,
		color: colors.mutedForeground,
	},
})

const tabs = [
	{ label: 'Teamspaces', icon: IconSquareLibrary },
	{ label: 'Recents', icon: IconClock },
	{ label: 'Favorites', icon: IconStar },
	{ label: 'Shared', icon: IconUsers },
]

export default function TabsActiveLabel() {
	return (
		<div {...stylex.props(s.column)}>
			<Tabs activeLabel defaultValue="Teamspaces">
				<TabsList aria-label="Library">
					<For each={tabs}>
						{(tab) => (
							<TabsTab value={tab.label} label={tab.label} icon={tab.icon} />
						)}
					</For>
				</TabsList>
				<For each={tabs}>
					{(tab) => (
						<TabsPanel value={tab.label}>
							<p {...stylex.props(s.panel)}>{tab.label} content goes here.</p>
						</TabsPanel>
					)}
				</For>
			</Tabs>
		</div>
	)
}
