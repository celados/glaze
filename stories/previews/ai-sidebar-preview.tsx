import {
	IconClock3,
	IconGitPullRequest,
	IconLayoutGrid,
	IconPlug,
	IconSquarePen,
} from '@celados/glaze/icons'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import {
	AISidebar,
	type SidebarResource,
	type SidebarResourceMove,
} from '../../patterns/agents/ai-sidebar'
import {
	Sidebar,
	SidebarContent,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarInset,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarProvider,
	SidebarTrigger,
} from '../../patterns/blocks/sidebar'

// The AI Sidebar in the app shell it was designed for, the Sidebar pattern:
// workspace actions, a "Projects" group holding the resource tree, and the
// selected resource in the inset.

const s = stylex.create({
	frame: {
		height: 640,
		minHeight: 0,
		width: 'min(100%, 960px)',
		overflow: 'hidden',
		borderRadius: 16,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: `color-mix(in oklch, ${colors.foreground} 8%, transparent)`,
		backgroundColor: colors.background,
	},
	sidebar: { height: '100%' },
	inset: { minHeight: 0, backgroundColor: colors.background },
	header: {
		display: 'flex',
		height: 56,
		flexShrink: 0,
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 16,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
		paddingInline: 16,
	},
	heading: { display: 'flex', minWidth: 0, alignItems: 'center', gap: 12 },
	titles: { minWidth: 0 },
	eyebrow: {
		margin: 0,
		fontSize: 10,
		fontWeight: 500,
		textTransform: 'uppercase',
		letterSpacing: '0.14em',
		color: colors.mutedForeground,
	},
	title: {
		margin: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		fontSize: 14,
		lineHeight: '20px',
		fontWeight: 500,
		color: colors.foreground,
	},
	badge: {
		flexShrink: 0,
		borderRadius: 9999,
		backgroundColor: colors.muted,
		paddingInline: 10,
		paddingBlock: 4,
		fontSize: 10,
		fontWeight: 500,
		color: colors.mutedForeground,
	},
	body: { flex: 1, minHeight: 0 },
	bodyContent: { padding: 32 },
	article: { marginInline: 'auto', maxWidth: 576 },
	kicker: {
		margin: 0,
		fontSize: 12,
		lineHeight: '16px',
		color: colors.mutedForeground,
	},
	resource: {
		margin: 0,
		marginTop: 8,
		fontSize: 24,
		lineHeight: '32px',
		fontWeight: 600,
		letterSpacing: '-.025em',
		color: colors.foreground,
	},
	lead: {
		margin: 0,
		marginTop: 12,
		maxWidth: 512,
		fontSize: 14,
		lineHeight: '24px',
		color: colors.mutedForeground,
	},
	notes: {
		marginTop: 32,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
		paddingTop: 24,
	},
	notesTitle: {
		margin: 0,
		fontSize: 14,
		lineHeight: '20px',
		fontWeight: 500,
		color: colors.foreground,
	},
	notesList: {
		margin: 0,
		marginTop: 12,
		paddingInlineStart: 20,
		listStyleType: 'disc',
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		fontSize: 14,
		lineHeight: '24px',
		color: colors.mutedForeground,
	},
})

const resources: SidebarResource[] = [
	{ id: 'design-system', label: 'Design system', kind: 'project' },
	{ id: 'client-portal', label: 'Client portal', kind: 'project' },
	{ id: 'marketing-site', label: 'Marketing website', kind: 'project' },
	{
		id: 'platform',
		label: 'Platform',
		kind: 'project',
		children: [
			{ id: 'api', label: 'API migration', kind: 'file' },
			{ id: 'billing', label: 'Billing states', kind: 'file' },
			{ id: 'docs', label: 'Read platform docs', kind: 'bookmark' },
		],
	},
	{ id: 'mobile-app', label: 'Mobile app', kind: 'project' },
	{ id: 'research-lab', label: 'Research lab', kind: 'folder' },
	{
		id: 'agent-workspace',
		label: 'Agent workspace',
		kind: 'project',
		children: [
			{
				id: 'resource-review',
				label: 'Review resource sidebar interaction details',
				kind: 'file',
			},
			{
				id: 'release-offer',
				label: 'Prepare release announcement',
				kind: 'file',
			},
			{
				id: 'haptics',
				label: 'Explore interaction feedback',
				kind: 'bookmark',
			},
			{ id: 'promotion', label: 'Plan launch distribution', kind: 'file' },
			{
				id: 'motion-research',
				label: 'Research motion implementation patterns',
				kind: 'bookmark',
			},
		],
	},
	{ id: 'release-notes', label: 'Release notes', kind: 'file' },
]

const actions = [
	{ label: 'New workspace', icon: IconSquarePen },
	{ label: 'Pull requests', icon: IconGitPullRequest },
	{ label: 'Sites', icon: IconLayoutGrid },
	{ label: 'Scheduled', icon: IconClock3 },
	{ label: 'Extensions', icon: IconPlug },
] as const

function findLabel(items: SidebarResource[], id: string): string | undefined {
	for (const item of items) {
		if (item.id === id) return item.label
		const child = item.children ? findLabel(item.children, id) : undefined
		if (child) return child
	}
}

/** A resource tree with inline renaming and nested drag and keyboard moves. */
export function AISidebarPreview() {
	const [active, setActive] = createSignal('resource-review')
	const [items, setItems] = createSignal(resources)
	const activeLabel = () => findLabel(items(), active()) ?? active()

	// A server round trip: the tree shows the move as pending until it settles.
	const move = async (_event: SidebarResourceMove) => {
		await new Promise((resolve) => window.setTimeout(resolve, 450))
	}

	return (
		<SidebarProvider width="16rem" persist={false} styles={s.frame}>
			<Sidebar styles={s.sidebar}>
				<SidebarContent>
					<SidebarGroup>
						<SidebarGroupContent>
							<SidebarMenu>
								<For each={actions}>
									{(action) => (
										<SidebarMenuItem>
											<SidebarMenuButton
												icon={action.icon}
												label={action.label}
											/>
										</SidebarMenuItem>
									)}
								</For>
							</SidebarMenu>
						</SidebarGroupContent>
					</SidebarGroup>

					<SidebarGroup>
						<SidebarGroupLabel>Projects</SidebarGroupLabel>
						<SidebarGroupContent>
							<AISidebar
								items={items()}
								activeId={active()}
								defaultExpandedIds={['platform', 'agent-workspace']}
								onActiveChange={setActive}
								onItemsChange={setItems}
								onMove={move}
								ariaLabel="Projects"
							/>
						</SidebarGroupContent>
					</SidebarGroup>
				</SidebarContent>
			</Sidebar>

			<SidebarInset styles={s.inset}>
				<header {...stylex.props(s.header)}>
					<div {...stylex.props(s.heading)}>
						<SidebarTrigger />
						<div {...stylex.props(s.titles)}>
							<p {...stylex.props(s.eyebrow)}>Workspace</p>
							<p {...stylex.props(s.title)}>Agent workspace</p>
						</div>
					</div>
					<span {...stylex.props(s.badge)}>Draft</span>
				</header>

				<ScrollArea styles={s.body}>
					<ScrollAreaViewport>
						<ScrollAreaContent styles={s.bodyContent}>
							<div {...stylex.props(s.article)}>
								<p {...stylex.props(s.kicker)}>Selected resource</p>
								<h3 {...stylex.props(s.resource)}>{activeLabel()}</h3>
								<p {...stylex.props(s.lead)}>
									Keep the resource tree predictable while files move between
									projects, labels overflow, and folders expand around the
									current selection.
								</p>
								<div {...stylex.props(s.notes)}>
									<p {...stylex.props(s.notesTitle)}>Interaction notes</p>
									<ul {...stylex.props(s.notesList)}>
										<li>Folders only reveal their contents.</li>
										<li>Files can be selected, moved, or renamed.</li>
										<li>Rejected moves return to their previous location.</li>
									</ul>
								</div>
							</div>
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar />
				</ScrollArea>
			</SidebarInset>
		</SidebarProvider>
	)
}
