import { Tabs, TabsList, TabsPanel, TabsTab } from '@celados/glaze/tabs'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	panel: {
		width: 200,
		margin: 0,
		fontSize: size.text,
		color: colors.mutedForeground,
	},
})

const items = ['Profile', 'Billing', 'Security', 'Notifications']

export default function TabsVertical() {
	return (
		<Tabs orientation="vertical" defaultValue="Profile">
			<TabsList aria-label="Settings">
				<For each={items}>
					{(item) => <TabsTab value={item} label={item} />}
				</For>
			</TabsList>
			<For each={items}>
				{(item) => (
					<TabsPanel value={item}>
						<p {...stylex.attrs(s.panel)}>{item} settings.</p>
					</TabsPanel>
				)}
			</For>
		</Tabs>
	)
}
