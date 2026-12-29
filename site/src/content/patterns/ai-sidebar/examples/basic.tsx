import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { AISidebar, type SidebarResource } from '~/patterns/agents/ai-sidebar'

const s = stylex.create({
	frame: {
		width: '100%',
		maxWidth: 288,
		height: 420,
		borderRadius: 16,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		backgroundColor: colors.background,
		padding: 8,
	},
	status: {
		margin: 0,
		marginTop: 12,
		fontSize: 13,
		color: colors.mutedForeground,
	},
	column: { display: 'flex', flexDirection: 'column', alignItems: 'center' },
})

const workspace: SidebarResource[] = [
	{
		id: 'launch',
		label: 'Spring launch',
		kind: 'project',
		children: [
			{ id: 'brief', label: 'Launch brief', kind: 'file' },
			{ id: 'copy', label: 'Announcement copy', kind: 'file' },
			{
				id: 'research',
				label: 'Research',
				kind: 'folder',
				children: [
					{ id: 'interviews', label: 'Customer interviews', kind: 'file' },
					{ id: 'pricing', label: 'Competitor pricing', kind: 'bookmark' },
				],
			},
		],
	},
	{
		id: 'support',
		label: 'Support',
		kind: 'project',
		children: [
			{ id: 'macros', label: 'Reply macros', kind: 'file' },
			{ id: 'escalations', label: 'Escalation guide', kind: 'file' },
		],
	},
	{ id: 'design-system', label: 'Design system notes', kind: 'bookmark' },
	{ id: 'scratch', label: 'Scratchpad', kind: 'file' },
]

export default function AISidebarBasic() {
	const [last, setLast] = createSignal(
		'Drag a row, or Alt+Shift+Arrow to move it',
	)
	return (
		<div {...stylex.attrs(s.column)}>
			<ScrollArea styles={s.frame}>
				<ScrollAreaViewport>
					<ScrollAreaContent>
						<AISidebar
							defaultItems={workspace}
							defaultActiveId="brief"
							defaultExpandedIds={['launch', 'research']}
							onMove={(move) => {
								setLast(
									`Moved ${move.itemId} ${move.position} ${move.targetId ?? 'the root'}`,
								)
							}}
							onRename={(item, label) => {
								setLast(`Renamed ${item.label} to ${label}`)
							}}
							ariaLabel="Workspace"
						/>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
			<p {...stylex.attrs(s.status)}>{last()}</p>
		</div>
	)
}
