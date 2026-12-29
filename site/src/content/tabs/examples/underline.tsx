import {
	IconLayoutGrid,
	IconListTodo,
	IconMessageSquare,
	IconUsers,
} from '@celados/glaze/icons'
import { Tabs, TabsList, TabsPanel, TabsTab } from '@celados/glaze/tabs'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', width: '100%' },
	panel: {
		margin: 0,
		paddingTop: 16,
		fontSize: size.text,
		color: colors.mutedForeground,
	},
})

const items = [
	{ value: 'overview', label: 'Overview', icon: IconLayoutGrid },
	{ value: 'tasks', label: 'Tasks', icon: IconListTodo },
	{ value: 'discussion', label: 'Discussion', icon: IconMessageSquare },
	{ value: 'members', label: 'Members', icon: IconUsers },
]

export default function TabsUnderline() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Tabs variant="underline" defaultValue="overview">
				<TabsList aria-label="Project">
					<For each={items}>
						{(item) => (
							<TabsTab value={item.value} label={item.label} icon={item.icon} />
						)}
					</For>
				</TabsList>
				<For each={items}>
					{(item) => (
						<TabsPanel value={item.value}>
							<p {...stylex.attrs(s.panel)}>{item.label} content.</p>
						</TabsPanel>
					)}
				</For>
			</Tabs>
		</div>
	)
}
