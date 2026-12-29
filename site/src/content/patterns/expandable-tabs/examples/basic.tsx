import {
	IconChevronRight,
	IconClipboardCheck,
	IconCloudUpload,
	IconFileText,
	IconInbox,
	IconMegaphone,
	IconMessageCircle,
	IconRocket,
	IconUsers,
	IconWorkflow,
	IconGitBranch,
	IconWebhook,
	IconRefreshCw,
} from '@celados/glaze/icons'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { ExpandableTabs } from '~/patterns/blocks/expandable-tabs'

const canHover = '@media (hover: hover) and (pointer: fine)'

const s = stylex.create({
	stage: {
		display: 'flex',
		minHeight: 320,
		width: '100%',
		alignItems: 'flex-end',
		justifyContent: 'center',
	},
	menu: { display: 'flex', width: 274, flexDirection: 'column', gap: 2 },
	row: {
		display: 'flex',
		width: '100%',
		alignItems: 'center',
		gap: 12,
		borderWidth: 0,
		borderRadius: 12,
		paddingInline: 12,
		paddingBlock: 10,
		textAlign: 'left',
		fontSize: 14,
		fontWeight: 500,
		color: colors.foreground,
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.muted },
		},
	},
	label: { flex: 1 },
	muted: { color: colors.mutedForeground, display: 'inline-flex' },
})

type Row = { icon: typeof IconFileText; label: string }

function Menu(props: { rows: Row[] }) {
	return (
		<div {...stylex.props(s.menu)}>
			<For each={props.rows}>
				{(row) => (
					<button type="button" {...stylex.props(s.row)}>
						<span {...stylex.props(s.muted)}>
							<row.icon size={16} />
						</span>
						<span {...stylex.props(s.label)}>{row.label}</span>
						<span {...stylex.props(s.muted)}>
							<IconChevronRight size={16} />
						</span>
					</button>
				)}
			</For>
		</div>
	)
}

export default function ExpandableTabsBasic() {
	return (
		<div {...stylex.props(s.stage)}>
			<ExpandableTabs
				items={[
					{
						id: 'launch',
						label: 'Launch',
						icon: <IconRocket size={16} />,
						content: (
							<Menu
								rows={[
									{ icon: IconFileText, label: 'Release brief' },
									{ icon: IconClipboardCheck, label: 'Launch checklist' },
									{ icon: IconMegaphone, label: 'Campaign notes' },
									{ icon: IconCloudUpload, label: 'Ship build' },
								]}
							/>
						),
					},
					{
						id: 'inbox',
						label: 'Inbox',
						icon: <IconInbox size={16} />,
						content: (
							<Menu
								rows={[
									{ icon: IconMessageCircle, label: 'Client feedback' },
									{ icon: IconUsers, label: 'Team requests' },
								]}
							/>
						),
					},
					{
						id: 'flows',
						label: 'Flows',
						icon: <IconWorkflow size={16} />,
						content: (
							<Menu
								rows={[
									{ icon: IconGitBranch, label: 'Trigger map' },
									{ icon: IconWebhook, label: 'Webhook runs' },
									{ icon: IconRefreshCw, label: 'Retry queue' },
								]}
							/>
						),
					},
				]}
			/>
		</div>
	)
}
