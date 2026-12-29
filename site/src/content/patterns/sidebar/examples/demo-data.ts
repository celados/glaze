// The content of FF's Sidebar docs page (app/docs/sidebar: page.tsx,
// example-data.ts, lib/docs/playgrounds/sidebar.tsx, lib/preset/sidebar-options.ts),
// shared by this page's examples and its playground. Icons are named and resolved
// to Glaze glyphs in demo-parts.tsx.

export type SidebarDocsIcon =
	| 'arrow-left'
	| 'bell'
	| 'brain'
	| 'calendar'
	| 'check'
	| 'clock'
	| 'corner-down-right'
	| 'folder'
	| 'globe'
	| 'home'
	| 'inbox'
	| 'lightbulb'
	| 'link'
	| 'mail'
	| 'more-horizontal'
	| 'message-circle'
	| 'moon'
	| 'more-vertical'
	| 'palette'
	| 'panel-left'
	| 'pencil'
	| 'play'
	| 'plus'
	| 'search'
	| 'settings'
	| 'shield'
	| 'sliders-horizontal'
	| 'square-library'
	| 'star'
	| 'user'
	| 'users'
	| 'x'

// ── Playground ──────────────────────────────────────────

type SidebarPlayCount3 = 0 | 1 | 2 | 3
type SidebarPlayCount2 = 0 | 1 | 2
type SidebarPlayStack = 'horizontal' | 'vertical'

/** `PlayState` of lib/preset/sidebar-options.ts: the Playground's controls. */
export type SidebarPlayState = {
	design: 'sidebar' | 'floating' | 'inset'
	collapsedBehavior: 'none' | 'hover' | 'click'
	state: 'opened' | 'closed' | 'loading'
	headerPrimary: 'dropdown' | 'logo' | 'none'
	headerStack: SidebarPlayStack
	headerActions: SidebarPlayCount2
	sectionsCollapsible: boolean
	sectionActions: SidebarPlayCount3
	l1Primary: 'threads' | 'menu'
	l1Children: boolean
	l1Actions: SidebarPlayCount3
	l1Badges: boolean
	l2Icon: boolean
	l2Actions: SidebarPlayCount3
	l2Badges: boolean
	footerPrimary: 'dropdown' | 'none'
	footerStack: SidebarPlayStack
	footerActions: SidebarPlayCount2
	footerCallout: 'none' | 'inline' | 'banner'
	footerCalloutStacked: boolean
}

/** `DEFAULT_STATE`. */
export const sidebarPlayDefaults: SidebarPlayState = {
	design: 'inset',
	collapsedBehavior: 'none',
	state: 'opened',
	headerPrimary: 'dropdown',
	headerStack: 'vertical',
	headerActions: 1,
	sectionsCollapsible: true,
	sectionActions: 1,
	l1Primary: 'threads',
	l1Children: false,
	l1Actions: 1,
	l1Badges: false,
	l2Icon: true,
	l2Actions: 1,
	l2Badges: true,
	footerPrimary: 'dropdown',
	footerStack: 'horizontal',
	footerActions: 2,
	footerCallout: 'none',
	footerCalloutStacked: false,
}

/** `ROW_ACTION_SET`: row actions are sliced from the end, the menu stays. */
export const sidebarPlayRowActions = [
	{ icon: 'plus', label: 'Add' },
	{ icon: 'pencil', label: 'Rename' },
	{ icon: 'more-vertical', label: 'More options', menu: true },
] as const

/** `GROUP_ACTION_SET`. */
export const sidebarPlayGroupActions = [
	{ icon: 'plus', label: 'Add item' },
	{ icon: 'sliders-horizontal', label: 'Section settings' },
	{ icon: 'more-vertical', label: 'More options' },
] as const

/** `HEADER_ACTION_SET`. */
export const sidebarPlayHeaderActions = [
	{ icon: 'plus', label: 'New', shortcut: 'shift+mod+o' },
	{ icon: 'users', label: 'Invite', shortcut: 'shift+mod+i' },
] as const

/** `FOOTER_ACTION_SET`. */
export const sidebarPlayFooterActions = [
	{ icon: 'settings', label: 'Settings' },
	{ icon: 'moon', label: 'Theme' },
] as const

/** `L2_ROWS`, hosted by every level-1 row while "Has children" is on. */
export const sidebarPlayLevel2 = [
	{ icon: 'folder', label: 'Design system', badge: '4' },
	{ icon: 'folder', label: 'Marketing site', badge: '2' },
	{ icon: 'folder', label: 'Travel app' },
] as const

/** `SECTION_LABELS`. */
export const sidebarPlaySectionLabels = {
	threads: ['fluid-functionalism', 'portfolio-site'],
	menu: ['Platform', 'Workspace'],
} as const

/** `SIDEBAR_THREADS` (rows 0-2 in the first section, 3-4 in the second). */
export const sidebarPlayThreads = [
	{ label: 'Sidebar component height in demo', status: 'active', badge: '2' },
	{ label: 'Sidebar component creation', status: 'idle', badge: '5' },
	{ label: 'Dark mode token audit', status: 'unread', badge: '3' },
	{ label: 'Scrollbar fade regression', status: 'idle', badge: '1' },
	{ label: 'Registry deploy pipeline', status: 'unread', badge: '7' },
] as const

/** `SIDEBAR_ITEMS`, the "Menu" primary element. */
export const sidebarPlayMenuItems = [
	{ icon: 'home', label: 'Home', active: true, badge: '3' },
	{ icon: 'inbox', label: 'Inbox', badge: '12' },
	{ icon: 'calendar', label: 'Calendar', badge: '5' },
	{ icon: 'bell', label: 'Notifications', badge: '8' },
	{ icon: 'star', label: 'Favorites', badge: '2' },
] as const

export const sidebarPlayWorkspace = {
	name: 'Acme Inc',
	tile: 'A',
	menu: [
		{ label: 'Acme Inc', tile: 'A', tone: 'foreground', checked: true },
		{ label: 'Fluid Labs', tile: 'F', tone: 'muted' },
		{ label: 'Personal', tile: 'P', tone: 'faint' },
		{ label: 'New workspace', tile: null },
	],
} as const

export const sidebarPlaySearch = {
	placeholder: 'Search…',
	shortcut: 'mod+k',
} as const

const sidebarPlayUser = {
	name: 'Micka Touillaud',
	menu: [
		{ icon: 'user', label: 'Profile' },
		{ icon: 'settings', label: 'Settings' },
		{ icon: 'arrow-left', label: 'Log out' },
	],
} as const

/** The row menu of a "More options" action (`Rename`, `Share`, `Delete`). */
export const sidebarPlayRowMenu = [
	{ icon: 'pencil', label: 'Rename' },
	{ icon: 'link', label: 'Share' },
	{ icon: 'x', label: 'Delete' },
] as const

/** The playground's footer callout (`FooterCallout`). */
export const sidebarPlayCallout = {
	title: 'Sidebar is here',
	description: 'New in Fluid Functionalism',
	icon: 'panel-left',
} as const

/** `CALLOUT_STACK`: the stacked callouts' three cards. */
export const sidebarCalloutStack = [
	{
		id: 'sidebar',
		icon: 'panel-left',
		title: 'Sidebar is here',
		desc: 'New in Fluid Functionalism',
	},
	{
		id: 'stars',
		icon: 'star',
		title: '500 stars',
		desc: 'Find the hidden mosaic',
	},
	{
		id: 'motion',
		icon: 'play',
		title: 'Motion guidelines',
		desc: 'Three spring tiers, one page',
	},
] as const

/** The stack's pile geometry (px / ratios) and per-card brand intensity. */
export const sidebarCalloutGeometry = {
	peek: 12,
	scale: 0.05,
	gap: 4,
	maxPeek: 2,
	inlineHeight: 64,
	bannerHeight: 180,
	/** Brand-mesh opacity multiplier per card (by its place in the stack). */
	meshSteps: [1, 0.4, 0.66],
	/** The inline tile's tint per card. */
	tileTints: ['#6B97FF40', '#6B97FF14', '#6B97FF26'],
	brand: '#6B97FF',
} as const

// ── Page examples (example-data.ts) ─────────────────────

export const sidebarAiWorkspace = 'Aurora AI'

export const sidebarAiNav = [
	{
		icon: 'message-circle',
		label: 'Chat',
		children: [
			{ label: 'Q3 board deck', badge: '12' },
			{ label: 'Postgres 16 plan', badge: '4' },
			{ label: 'Onboarding emails' },
		],
	},
	{
		icon: 'brain',
		label: 'Agents',
		children: [
			{ label: 'Support triage', badge: '18' },
			{ label: 'Release notes' },
			{ label: 'SQL analyst' },
		],
	},
	{
		icon: 'square-library',
		label: 'Knowledge',
		children: [
			{ label: 'Product docs', badge: '1.2k' },
			{ label: 'Support macros' },
			{ label: 'API reference' },
		],
	},
	{
		icon: 'play',
		label: 'Runs',
		children: [
			{ label: 'In progress', badge: '3' },
			{ label: 'Completed' },
			{ label: 'Failed', badge: '1' },
		],
	},
	{
		icon: 'check',
		label: 'Evals',
		children: [
			{ label: 'Refusal suite', badge: '98%' },
			{ label: 'Retrieval recall', badge: '91%' },
			{ label: 'Jailbreak probes' },
		],
	},
] as const

type WikiBranch = {
	icon: SidebarDocsIcon
	label: string
	children: readonly { icon: SidebarDocsIcon; label: string }[]
}

export const sidebarWikiPrivate: readonly WikiBranch[] = [
	{
		icon: 'pencil',
		label: 'Drafts',
		children: [
			{ icon: 'star', label: 'Onboarding revamp' },
			{ icon: 'search', label: 'Competitor teardown' },
		],
	},
	{
		icon: 'calendar',
		label: 'Weekly notes',
		children: [
			{ icon: 'clock', label: 'Week 35 — planning' },
			{ icon: 'mail', label: 'Week 34 — retro' },
		],
	},
]

export const sidebarWikiShared: readonly WikiBranch[] = [
	{
		icon: 'brain',
		label: 'Engineering',
		children: [
			{ icon: 'link', label: 'API guidelines' },
			{ icon: 'play', label: 'Release process' },
		],
	},
	{
		icon: 'globe',
		label: 'Product hub',
		children: [
			{ icon: 'message-circle', label: 'Customer interviews' },
			{ icon: 'star', label: 'Roadmap' },
		],
	},
]

export const sidebarWikiRecent: readonly WikiBranch[] = [
	{
		icon: 'clock',
		label: 'Today',
		children: [
			{ icon: 'star', label: 'Onboarding revamp' },
			{ icon: 'link', label: 'API guidelines' },
		],
	},
	{
		icon: 'calendar',
		label: 'Yesterday',
		children: [
			{ icon: 'message-circle', label: 'Customer interviews' },
			{ icon: 'play', label: 'Release process' },
		],
	},
]

export const sidebarAiThreads = [
	{ label: 'Summarise the Q3 board deck', status: 'active', badge: '12' },
	{ label: 'Migration plan for Postgres 16', status: 'unread', badge: '4' },
	{
		label: 'Why does retrieval miss the changelog?',
		status: 'idle',
		badge: '6',
	},
	{ label: 'Rewrite the onboarding emails', status: 'idle', badge: '8' },
	{ label: 'Debug the eval harness timeout', status: 'unread', badge: '9' },
	{ label: 'Draft the launch announcement', status: 'idle', badge: '5' },
	{ label: 'Compare embedding models', status: 'idle', badge: '3' },
] as const

export const sidebarAiCallout = {
	title: 'Aurora 2 is here',
	media: 'Longer context, faster agents',
	icon: 'See what changed',
} as const

/** The page's workspace switcher menu (`WorkspaceMenuItems`). */
export const sidebarDocsWorkspace = sidebarPlayWorkspace

export const sidebarDocsUser = sidebarPlayUser

/** Header/footer previews. */
export const sidebarHeaderFooter = {
	searchShortcut: 'mod+k',
	newThread: { label: 'New thread', shortcut: 'shift+mod+o' },
	footerRows: [
		{ icon: 'settings', label: 'Settings' },
		{ icon: 'lightbulb', label: "What's new" },
	],
} as const

/**
 * The "No icon rail version?" comparison (RAIL_GROUPS, RAIL_PHASES, cursor
 * geometry).
 */
export const sidebarRailGroups = [
	{
		label: 'Workspace',
		items: [
			{ icon: 'message-circle', label: 'Chat' },
			{ icon: 'brain', label: 'Agents' },
			{ icon: 'square-library', label: 'Knowledge' },
		],
	},
	{
		label: 'Operations',
		items: [
			{ icon: 'play', label: 'Runs' },
			{ icon: 'star', label: 'Evals' },
			{ icon: 'settings', label: 'Settings' },
		],
	},
] as const

export const sidebarRailPhases = [
	'rest',
	'hover-0',
	'hover-1',
	'hover-2',
	'hover-3',
	'away',
] as const
export const sidebarRailPhaseMs = {
	rest: 900,
	'hover-0': 1600,
	'hover-1': 1600,
	'hover-2': 1600,
	'hover-3': 1600,
	away: 1500,
} as const
export const sidebarRailHoverTargets = [0, 1, 2, 3] as const
export const sidebarRailCaptions = {
	rail: 'Icon rail: six glyphs, one tooltip at a time',
	peek: 'Peek on hover: the whole sidebar, one hover',
} as const

/** The alignment demo's icon buttons. */
export const sidebarAlignHeaderIcons = [
	{ icon: 'search', label: 'Search' },
	{ icon: 'plus', label: 'New thread' },
	{ icon: 'sliders-horizontal', label: 'Filters' },
] as const

export const sidebarAlignFooterIcons = [
	{ icon: 'settings', label: 'Settings' },
	{ icon: 'inbox', label: 'Inbox' },
] as const

/** The settings dialog (registry/blocks/dialog-sidebar/settings-dialog.tsx). */
export const sidebarSettings = {
	sections: [
		{
			id: 'general',
			label: 'General',
			icon: 'settings',
			description: 'Workspace name, language, and region.',
		},
		{
			id: 'notifications',
			label: 'Notifications',
			icon: 'bell',
			description: 'What reaches your inbox and when.',
		},
		{
			id: 'appearance',
			label: 'Appearance',
			icon: 'palette',
			description: 'Theme and density for this device.',
		},
		{
			id: 'security',
			label: 'Security',
			icon: 'shield',
			description: 'Sign-in protection and active sessions.',
		},
		{
			id: 'members',
			label: 'Members',
			icon: 'users',
			description: 'Who can access this workspace.',
		},
	],
	members: [
		{ name: 'Jane Doe', email: 'jane@acme.com', role: 'owner' },
		{ name: 'Sam Park', email: 'sam@acme.com', role: 'admin' },
		{ name: 'Ravi Patel', email: 'ravi@acme.com', role: 'member' },
	],
	languages: [
		{ value: 'en', label: 'English' },
		{ value: 'fr', label: 'Français' },
		{ value: 'de', label: 'Deutsch' },
		{ value: 'ja', label: '日本語' },
	],
	timezones: [
		{ value: 'utc-8', label: '(UTC−8) Pacific' },
		{ value: 'utc-5', label: '(UTC−5) Eastern' },
		{ value: 'utc+0', label: '(UTC+0) London' },
		{ value: 'utc+1', label: '(UTC+1) Paris' },
		{ value: 'utc+9', label: '(UTC+9) Tokyo' },
	],
} as const

/** The banner callout's art: the brand mesh, scaled per card by `meshAt`. */
export const calloutBanner =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='180'%3E%3Cdefs%3E%3CradialGradient id='a' cx='12%25' cy='16%25' r='70%25'%3E%3Cstop offset='0%25' stop-color='%236B97FF' stop-opacity='0.9'/%3E%3Cstop offset='100%25' stop-color='%236B97FF' stop-opacity='0'/%3E%3C/radialGradient%3E%3CradialGradient id='b' cx='90%25' cy='12%25' r='65%25'%3E%3Cstop offset='0%25' stop-color='%236B97FF' stop-opacity='0.45'/%3E%3Cstop offset='100%25' stop-color='%236B97FF' stop-opacity='0'/%3E%3C/radialGradient%3E%3CradialGradient id='c' cx='82%25' cy='94%25' r='75%25'%3E%3Cstop offset='0%25' stop-color='%236B97FF' stop-opacity='0.8'/%3E%3Cstop offset='100%25' stop-color='%236B97FF' stop-opacity='0'/%3E%3C/radialGradient%3E%3CradialGradient id='d' cx='24%25' cy='90%25' r='68%25'%3E%3Cstop offset='0%25' stop-color='%236B97FF' stop-opacity='0.55'/%3E%3Cstop offset='100%25' stop-color='%236B97FF' stop-opacity='0'/%3E%3C/radialGradient%3E%3C/defs%3E%3Crect width='320' height='180' fill='%23ffffff'/%3E%3Crect width='320' height='180' fill='%236B97FF' fill-opacity='0.2'/%3E%3Crect width='320' height='180' fill='url(%23a)'/%3E%3Crect width='320' height='180' fill='url(%23b)'/%3E%3Crect width='320' height='180' fill='url(%23c)'/%3E%3Crect width='320' height='180' fill='url(%23d)'/%3E%3C/svg%3E"

/** The footer user row's portrait (FF's /micka.png). */
export const userAvatar =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' fill='%23c7d2fe'/%3E%3Ccircle cx='20' cy='16' r='7' fill='%236366f1'/%3E%3Crect x='8' y='26' width='24' height='18' rx='12' fill='%236366f1'/%3E%3C/svg%3E"
