import { Tabs, TabsList, TabsPanel, TabsTab } from '@celados/glaze/tabs'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 16, width: '100%' },
	panel: {
		margin: 0,
		paddingInline: 12,
		fontSize: size.text,
		color: colors.mutedForeground,
	},
})

const tabs = ['Teamspaces', 'Recents', 'Favorites', 'Shared']

export default function TabsBasic() {
	const [selected, setSelected] = createSignal('Teamspaces')
	return (
		<div {...stylex.props(s.column)}>
			<Tabs
				value={selected()}
				onValueChange={(next) => next !== null && setSelected(next)}
			>
				<TabsList aria-label="Library">
					<For each={tabs}>{(tab) => <TabsTab value={tab} label={tab} />}</For>
				</TabsList>
				<For each={tabs}>
					{(tab) => (
						<TabsPanel value={tab}>
							<p {...stylex.props(s.panel)}>{tab} content goes here.</p>
						</TabsPanel>
					)}
				</For>
			</Tabs>
		</div>
	)
}
