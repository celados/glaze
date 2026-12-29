import {
	IconArchive,
	IconBell,
	IconCopy,
	IconDownload,
	IconSend,
	IconSettings,
} from '@celados/glaze/icons'
import { button } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { ExpandableActionBar } from '~/patterns/blocks/expandable-action-bar'

const s = stylex.create({
	column: {
		display: 'flex',
		width: '100%',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 24,
	},
	rail: {
		display: 'flex',
		minHeight: 96,
		width: '100%',
		alignItems: 'center',
		justifyContent: 'center',
	},
})

export default function ExpandableActionBarBasic() {
	const [expanded, setExpanded] = createSignal(false)
	const [active, setActive] = createSignal('send')
	const actions = [
		{ id: 'send', label: 'Send', icon: <IconSend size={16} />, shortcut: 'S' },
		{ id: 'copy', label: 'Copy', icon: <IconCopy size={16} />, shortcut: 'C' },
		{
			id: 'download',
			label: 'Export',
			icon: <IconDownload size={16} />,
			shortcut: 'E',
		},
		{ id: 'archive', label: 'Archive', icon: <IconArchive size={16} /> },
		{ id: 'alerts', label: 'Alerts', icon: <IconBell size={16} />, badge: '3' },
		{ id: 'settings', label: 'Settings', icon: <IconSettings size={16} /> },
	]
	return (
		<div {...stylex.props(s.column)}>
			<div {...stylex.props(s.rail)}>
				<ExpandableActionBar
					items={actions.map((item) => ({
						...item,
						active: item.id === active(),
					}))}
					expanded={expanded()}
					onExpandedChange={setExpanded}
					activeId={active()}
					onAction={(item) => setActive(item.id)}
				/>
			</div>
			<button
				type="button"
				onClick={() => setExpanded((value) => !value)}
				{...button({ variant: 'secondary', size: 'compact' })}
			>
				{expanded() ? 'Collapse' : 'Expand'}
			</button>
		</div>
	)
}
