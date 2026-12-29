import type { JSX } from '@solidjs/web'

import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import { CompactSwap } from '../../patterns/blocks/card-folder/compact-swap'
import { ExpandableActionBar } from '../../patterns/blocks/expandable-action-bar'
import { ExpandableTabs } from '../../patterns/blocks/expandable-tabs'
import { MorphingTabs } from '../../patterns/blocks/morphing-tabs'
import { OverflowActions } from '../../patterns/blocks/overflow-actions'
import {
	compactPress,
	compactMotion,
} from '../../patterns/shared/compact-motion'
import * as I from '../../src/components/icons'
import { motion } from '../../src/components/motion'
import {
	attachActionPreviewIcon,
	attachActionPreviewToggle,
} from './compact-block-motion'
import {
	actionPreviewStyles as a,
	compactPreviewStyles as s,
} from './compact-block-previews.stylex'
export function OverflowActionsPreview() {
	const [expanded, setExpanded] = createSignal(false)
	return (
		<div {...stylex.props(a.overflowPreview)}>
			<OverflowActions
				primaryActions={[
					{ id: 'preview', label: 'Preview', icon: <I.IconEye size={16} /> },
					{ id: 'pin', label: 'Pin', icon: <I.IconPin size={16} /> },
				]}
				overflowActions={[
					{
						id: 'branch',
						label: 'Branch',
						icon: <I.IconGitBranch size={16} />,
					},
					{
						id: 'schedule',
						label: 'Schedule',
						icon: <I.IconCalendarClock size={16} />,
					},
				]}
				expanded={expanded()}
				onExpandedChange={setExpanded}
				openLabel="Open action rail"
				closeLabel="Collapse action rail"
			/>
		</div>
	)
}
export function ExpandableActionBarPreview() {
	const [expanded, setExpanded] = createSignal(false),
		[active, setActive] = createSignal('send'),
		press = compactPress(0.96, 1.02, {
			stiffness: 550,
			damping: 30,
			mass: 1,
			restSpeed: 10,
		}),
		toggle = compactMotion(expanded, attachActionPreviewToggle)
	const actions = [
		{
			id: 'send',
			label: 'Send',
			icon: (
				<span
					{...stylex.props(a.previewHoverIcon)}
					ref={motion<HTMLElement>((element) =>
						attachActionPreviewIcon(element, 'send'),
					)}
				>
					<I.IconSend size={16} />
				</span>
			),
			shortcut: 'S',
		},
		{
			id: 'copy',
			label: 'Copy',
			icon: (
				<span
					{...stylex.props(a.previewHoverIcon)}
					ref={motion<HTMLElement>((element) =>
						attachActionPreviewIcon(element, 'copy'),
					)}
				>
					<I.IconCopy size={16} />
				</span>
			),
			shortcut: 'C',
		},
		{
			id: 'download',
			label: 'Export',
			icon: (
				<span
					{...stylex.props(a.previewHoverIcon)}
					ref={motion<HTMLElement>((element) =>
						attachActionPreviewIcon(element, 'download'),
					)}
				>
					<I.IconDownload size={16} />
				</span>
			),
			shortcut: 'E',
		},
		{
			id: 'archive',
			label: 'Archive',
			icon: (
				<span
					{...stylex.props(a.previewHoverIcon)}
					ref={motion<HTMLElement>((element) =>
						attachActionPreviewIcon(element, 'archive'),
					)}
				>
					<I.IconArchive size={16} />
				</span>
			),
		},
		{
			id: 'alerts',
			label: 'Alerts',
			icon: (
				<span
					{...stylex.props(a.previewHoverIcon)}
					ref={motion<HTMLElement>((element) =>
						attachActionPreviewIcon(element, 'alerts'),
					)}
				>
					<I.IconBell size={16} />
				</span>
			),
			badge: '3',
		},
		{
			id: 'settings',
			label: 'Settings',
			icon: (
				<span
					{...stylex.props(a.previewHoverIcon)}
					ref={motion<HTMLElement>((element) =>
						attachActionPreviewIcon(element, 'settings'),
					)}
				>
					<I.IconSettings size={16} />
				</span>
			),
		},
	]
	return (
		<div {...stylex.props(a.preview)}>
			<div {...stylex.props(a.previewRail)}>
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
				ref={press}
				type="button"
				onClick={() => setExpanded((value) => !value)}
				{...stylex.props(a.previewToggle)}
			>
				<span ref={toggle} {...stylex.props(a.previewToggleIcon)}>
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
					>
						<path d="M 9 21 L 3 21 L 3 15" />
						<path d="M 15 3 L 21 3 L 21 9" />
						<line x1="14" x2="21" y1="10" y2="3" />
						<line x1="3" x2="10" y1="21" y2="14" />
					</svg>
				</span>
				<CompactSwap kind="toggle" value={expanded() ? 'Collapse' : 'Expand'}>
					{expanded() ? 'Collapse' : 'Expand'}
				</CompactSwap>
			</button>
		</div>
	)
}
type MenuIcon = (props: { size?: number }) => JSX.Element
function Menu(props: { rows: { icon: MenuIcon; label: string }[] }) {
	return (
		<div {...stylex.props(s.menu)}>
			<For each={props.rows}>
				{(row) => (
					<button type="button" {...stylex.props(s.row)}>
						<span {...stylex.props(s.muted)}>
							<row.icon size={16} />
						</span>
						<span {...stylex.props(s.rowLabel)}>{row.label}</span>
						<I.IconChevronRight size={16} {...stylex.props(s.muted)} />
					</button>
				)}
			</For>
		</div>
	)
}
export function ExpandableTabsPreview() {
	return (
		<div {...stylex.props(s.tabs)}>
			<ExpandableTabs
				items={[
					{
						id: 'launch',
						label: 'Launch',
						icon: <I.IconRocket size={16} />,
						content: (
							<Menu
								rows={[
									{ icon: I.IconFileText, label: 'Release Brief' },
									{ icon: I.IconClipboardCheck, label: 'Launch Checklist' },
									{ icon: I.IconMegaphone, label: 'Campaign Notes' },
									{ icon: I.IconCalendarClock, label: 'Rollout Calendar' },
									{ icon: I.IconCloudUpload, label: 'Ship Build' },
								]}
							/>
						),
					},
					{
						id: 'inbox',
						label: 'Inbox',
						icon: <I.IconInbox size={16} />,
						content: (
							<Menu
								rows={[
									{ icon: I.IconMessageCircle, label: 'Client Feedback' },
									{ icon: I.IconUsers, label: 'Team Requests' },
									{ icon: I.IconBadgeCheck, label: 'Approval Notes' },
								]}
							/>
						),
					},
					{
						id: 'flows',
						label: 'Flows',
						icon: <I.IconWorkflow size={16} />,
						content: (
							<Menu
								rows={[
									{ icon: I.IconGitBranch, label: 'Trigger Map' },
									{ icon: I.IconWebhook, label: 'Webhook Runs' },
									{ icon: I.IconRefreshCw, label: 'Retry Queue' },
								]}
							/>
						),
					},
					{
						id: 'assets',
						label: 'Assets',
						icon: <I.IconPackageOpen size={16} />,
						content: (
							<Menu
								rows={[
									{ icon: I.IconSwatchBook, label: 'Brand Kit' },
									{ icon: I.IconImages, label: 'Mockup Library' },
									{ icon: I.IconBrush, label: 'Design Tokens' },
									{ icon: I.IconCloudUpload, label: 'Export Queue' },
								]}
							/>
						),
					},
					{
						id: 'status',
						label: 'Status',
						icon: <I.IconChartSpline size={16} />,
						content: (
							<Menu
								rows={[
									{ icon: I.IconGauge, label: 'Activation' },
									{ icon: I.IconChartSpline, label: 'Conversion' },
									{ icon: I.IconSiren, label: 'Incidents' },
								]}
							/>
						),
					},
				]}
			/>
		</div>
	)
}
const rooms = [
	{
		id: 'room-2',
		eyebrow: 'quiet focus',
		title: 'Room 2',
		detail:
			'A small space for the work that needs a little more air around it.',
	},
	{
		id: 'general',
		eyebrow: 'shared space',
		title: 'General',
		detail:
			'The common room for notes, links and the ideas that are still finding their shape.',
	},
	{
		id: 'archive',
		eyebrow: 'kept close',
		title: 'Archive',
		detail:
			'Past rooms stay available without competing with the conversations in motion.',
	},
]
export function MorphingTabsPreview() {
	const [items, setItems] = createSignal(
			rooms.map((room) => ({
				id: room.id,
				label: room.title,
				content: (
					<div {...stylex.props(s.room)}>
						<div {...stylex.props(s.roomInner)}>
							<p {...stylex.props(s.eyebrow)}>{room.eyebrow}</p>
							<h3 {...stylex.props(s.roomTitle)}>{room.title}</h3>
							<p {...stylex.props(s.roomDetail)}>{room.detail}</p>
							<div {...stylex.props(s.roomHint)}>
								<span
									{...stylex.props(
										s.dot,
										room.id === 'room-2'
											? s.orange
											: room.id === 'general'
												? s.green
												: s.purple,
									)}
								/>
								drag any room to reorder
							</div>
						</div>
					</div>
				),
			})),
		),
		[value, setValue] = createSignal<string | null>('room-2')
	return (
		<div {...stylex.props(s.rooms)}>
			<MorphingTabs
				items={items()}
				value={value()}
				onValueChange={setValue}
				onOrderChange={(ids) =>
					setItems((current) =>
						ids.flatMap((id) => {
							const item = current.find((item) => item.id === id)
							return item ? [item] : []
						}),
					)
				}
				onClose={(id) =>
					setItems((current) => {
						const next = current.filter((item) => item.id !== id)
						if (id === value()) setValue(next[0]?.id ?? null)
						return next
					})
				}
				ariaLabel="Rooms"
				class={stylex.props(s.roomRoot).class}
			/>
		</div>
	)
}
