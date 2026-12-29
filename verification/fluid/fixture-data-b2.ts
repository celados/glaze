// Scenario data of Phase 2 shard B2 (carousel dots, file thumbnail, table,
// sidebar). Same rules as fixture-data.ts: framework-free, copied verbatim into
// the pinned FF checkout (`data-b2.ts`) and imported by the Glaze fixtures.

/**
 * Carousel dots case: five dots on slide 1. `mode=autoplay` runs the fill over
 * `dotsDuration` per slide, `mode=progress` pins the fill at half.
 */
export const dotsCount = 5
export const dotsInitial = 1
export const dotsDuration = 800
export const dotsProgress = 0.5

/**
 * File thumbnail case: a PNG and a text file at four sizes. `mode=radius` adds
 * an explicit nested radius. PDFs need pdf.js and a worker the comparison does
 * not load, so they are covered by the semantic tests only.
 */
export const thumbnailSizes = [32, 48, 64, 96] as const
export const thumbnailRadius = 4
const thumbnailPng =
	'iVBORw0KGgoAAAANSUhEUgAAAGAAAABICAIAAACGBWc0AAAGT0lEQVR4Ae3BS8vve0HG4ev+8KcSxBcQQQcK1jBoEMQKKmI1CAyjoxjCzo2ilKUlVBiREGEoFSiKJEVgWZKlJEhoRpMa9AqKDnQYNYqgA/H79gp80LW3uNbDc117/Nq/ypmTa07OnFw5c3LmypmTM1dOzpxcc3Lm5MqZkzNXzpycuXJy5uSakzMnV86cnLly5uTMlZMzJ9ecnDm5cubkzJUzJ2eunJw5uebkzMmVMydnrpw5OXPl5MzJNSdnTq6cOTlz5czJmesmD+5wMw/ucJMHd7iZB3e4yYM73MyDO9zkwR1u5sEdbvLgDjfz4A43eXCHm3lwh5s8R970pn/zeXzkA6/yJXAzz4W3vPFf3Om1b/oPfPSDr/Syuskz7q0v/pMv2A+/8T/xsQ+9wsskY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxP/XiP/ri/cCL/2WMMcYYY4wxxhhjjDHGGJOIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIyNve8A+e1ve/4b9FRERERERERERERCQRERERERERERERERERERERERERERERERERefsLf++lec0L/yMiIiIiIiIiIiIicjP32bxEiYiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiPzs6//Oy+H7Xv+/IiIiIiIiIiIiInIz99y8FImIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiMg7Xve3Xj6vft3/iYiIiIiIiIiIiNzM/TdP7Sb3X57azdx/89Rucv/lqd3M/TdP7Sb3X57azdx/89Rucv/lqWWMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGPe/clv8vL5xCdvxhhjjDHGGGOMMcYYc5N7Li9FxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxvzap77Ry+FPPvUVxhhjjDHGGGOMMcYYY25yn+UlyhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhjznk9/g5fm45/+SmOMMcYYY4wxxhhjjDEmEREREREREREREREREREREREREREREREREZH3/tnXe1p/9GdfJSIiIiIiIiIiIiIiiYiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIjIr3/m63zxPvaZV4iIiIiIiIiIiIiIiNzMM+43Pvu1uX7iu/7ZF+Cjn33lnHZ5mdzkufC+z33NnDd/x7/6PD7yuVfNqeNldTPPkQ/8xVfPlTMnZ66cnDnt8iVwkwd3uJkHd7jJgzvczIM73OTBHW7mwR1u8uAON/PgDjd5cIebeXCH27//9s/48vmhF37Es+3my+oPPvz7+NEf/0HPqjwDfu+3/lBEREREREREREREREREREREREREREREREREbp4NH/nQx/Bjb3yNZ0yeJb/7wY8bY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcbcPGN+5wN/jBfe/GrPhptn0off/wm8+Jbv9eWWZ9iH3venIiIiIiIiIiIiIiIiIiIiIiIiIiIiskdPHnvmvfknvydnTs5cOXNy5srJmZNrTs6cXDlzcubKmZMzV07OnFxzcubkypmTM1fOnJy58jx4/29+WkRERERERERERERERERERERERERkj5489vx4609/91w5c3LmysmZk2tOzpxcOXNy5sqZkzNXTs6cXHNy5uTKmZMzV86cnLn26Mljz5u3vf075+TMlZMzJ9ecnDm5cubkzJUzJ2eunJw5uebkzMmVMydnrpw5OXPlOfTe9/y5McYYY4wxxhhjjDHGGGOMMcYYY4wxZo+ePPbcesc7vj0nZ06uOTlzcuXMyZkrZ07OXDk5c3LNyZmTK2dOzlw5c3LmyvPs3e/+S2OMMcYYY4wxxhhjjDHGGGOMMcaYPXry2PPvF37u23LNyZmTK2dOzlw5c3LmysmZk2tOzpxcOXNy5sqZkzPXHj157L74xZ//1pw5uXLm5MyVMydnrpycObnm5MzJlTMnZ66cOTlz5R755V/5axERERERERERERERERHZoyeP3Tvveue35MzJmStnTs5cOTlzcs3JmZMrZ07OXDlzcubKffTOd/2NiIiIiIiIiIiIiIjIHj157P761V/65rly5uTMlZMzJ9ecnDm5cubkzJUzJ2eu/wf9LM75gYChRQAAAABJRU5ErkJggg=='
/** A one-page PDF (a blue rectangle), enough for pdf.js to render. */
function minimalPdf() {
	const content = '0.2 0.4 0.8 rg 20 20 160 240 re f'
	const bodies = [
		'<< /Type /Catalog /Pages 2 0 R >>',
		'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
		'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 280] /Contents 4 0 R >>',
		`<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
	]
	let out = '%PDF-1.4\n'
	const offsets = bodies.map((body, i) => {
		const at = out.length
		out += `${i + 1} 0 obj\n${body}\nendobj\n`
		return at
	})
	const xref = out.length
	out += `xref\n0 ${bodies.length + 1}\n0000000000 65535 f \n`
	for (const at of offsets) out += `${String(at).padStart(10, '0')} 00000 n \n`
	out += `trailer\n<< /Size ${bodies.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
	return out
}
export function thumbnailFiles() {
	const bytes = Uint8Array.from(atob(thumbnailPng), (c) => c.charCodeAt(0))
	return {
		image: new File([bytes], 'photo.png', { type: 'image/png' }),
		text: new File(['hello'], 'notes.txt', { type: 'text/plain' }),
		pdf: new File([minimalPdf()], 'brief.pdf', { type: 'application/pdf' }),
		badPdf: new File(['not a pdf'], 'broken.pdf', { type: 'application/pdf' }),
	}
}

/**
 * Table case: a header row and five body rows in a 480px box. `mode=cells`
 * leaves only text; the default keeps every row hover-enabled.
 */
export const tableWidth = 480
export const tableColumns = ['Name', 'Role', 'Status'] as const
export const tableRows = [
	['Ada Lovelace', 'Engineer', 'Active'],
	['Grace Hopper', 'Admiral', 'Active'],
	['Alan Turing', 'Researcher', 'Away'],
	['Edsger Dijkstra', 'Professor', 'Active'],
	['Margaret Hamilton', 'Director', 'Offline'],
] as const

/**
 * Sidebar case: a 720x480 frame (the sidebar is `h-svh` by default; the fixture
 * pins it to the frame). `?mode=` picks the composition: `default` (the
 * `sidebar` variant, expanded), `floating`, `inset`, `right`, `static`
 * (collapsible none), `collapsed`, `peek` (hover) and `peek-click`, and `parts`
 * (trailing actions, badges, row sizes and variants, status dots, header
 * actions), `short` and `short-platform` (see `sidebarShortHeights`),
 * `two-line` and `icon-two-line` (the header and footer rows with a
 * `description`, see `sidebarAccounts`); compact is the size theme
 * (`?size=compact`).
 */
export const sidebarFrame = { width: 720, height: 480 } as const
/**
 * `mode=short` (collapsible group first) and `mode=short-platform` (the
 * sub-menu group first): frames short enough that the content overflows in
 * every open/closed state and nothing needs scrolling into view.
 */
export const sidebarShortHeights = {
	short: 300,
	'short-platform': 260,
} as const
export const sidebarModes = [
	'default',
	'floating',
	'inset',
	'right',
	'static',
	'collapsed',
	'peek',
	'peek-click',
	'parts',
	'short',
	'short-platform',
	'two-line',
	'icon-two-line',
] as const
export type SidebarMode = (typeof sidebarModes)[number]
export const sidebarCopy = {
	workspace: 'Acme Inc',
	platform: 'Platform',
	nav: [
		{ key: 'dashboard', label: 'Dashboard', icon: 'home', active: true },
		{ key: 'inbox', label: 'Inbox', icon: 'inbox', badge: '12' },
		{ key: 'projects', label: 'Projects', icon: 'folder', sub: true },
		{ key: 'alerts', label: 'Alerts', icon: 'bell', disabled: true },
	],
	projects: ['Design system', 'Marketing site', 'Mobile app'],
	threads: 'Threads',
	threadItems: [
		{ key: 'launch', label: 'Launch plan', status: 'active' },
		{ key: 'pricing', label: 'Pricing review', status: 'unread' },
		{ key: 'retro', label: 'Retro notes', status: 'idle' },
	],
	settings: 'Settings',
	title: 'Overview',
	body: 'Pick a row in the sidebar.',
} as const

/**
 * `mode=two-line` (expanded) and `mode=icon-two-line` (on the icon rail): the
 * header's workspace switcher (plan under the name) and the footer's account
 * row (email under the name), `size="lg"` rows with an avatar `icon`, a
 * `description` and a chevron `trailing`. The email is long enough to
 * truncate.
 */
export const sidebarAccounts = {
	workspace: { label: 'Acme Inc', description: 'Pro plan', initials: 'A' },
	account: {
		label: 'Ada Lovelace',
		description: 'ada.lovelace@analytical-engine.example',
		initials: 'AL',
	},
} as const

/** Lucide outline glyphs of the sidebar case, in the shape of `fixtureIcons`. */
export const sidebarIcons = {
	home: [
		{ tag: 'path', d: 'M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8' },
		{
			tag: 'path',
			d: 'M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
		},
	],
	inbox: [
		{ tag: 'path', d: 'M22 12h-6l-2 3h-4l-2-3H2' },
		{
			tag: 'path',
			d: 'M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z',
		},
	],
	folder: [
		{
			tag: 'path',
			d: 'M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z',
		},
	],
	bell: [
		{ tag: 'path', d: 'M10.268 21a2 2 0 0 0 3.464 0' },
		{
			tag: 'path',
			d: 'M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326',
		},
	],
	chevrons: [
		{ tag: 'path', d: 'm7 15 5 5 5-5' },
		{ tag: 'path', d: 'm7 9 5-5 5 5' },
	],
	plus: [
		{ tag: 'path', d: 'M5 12h14' },
		{ tag: 'path', d: 'M12 5v14' },
	],
	settings: [
		{
			tag: 'path',
			d: 'M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915',
		},
		{ tag: 'circle', cx: 12, cy: 12, r: 3 },
	],
} as const
export type SidebarIconName = keyof typeof sidebarIcons

/** The `parts` composition: one row per trailing-control combination. */
export const sidebarParts = {
	header: 'Workspace',
	other: 'Another group',
	rows: [
		{
			key: 'hover-action',
			label: 'Hover action',
			icon: 'home',
			action: 'hover',
		},
		{ key: 'action', label: 'Always action', icon: 'inbox', action: 'always' },
		{
			key: 'cluster',
			label: 'Action cluster',
			icon: 'folder',
			action: 'cluster',
		},
		{
			key: 'badge',
			label: 'Badge and action',
			icon: 'bell',
			badge: '3',
			action: 'hover',
		},
		{ key: 'small', label: 'Small row', size: 'sm' },
		{ key: 'large', label: 'Large row', size: 'lg' },
		{ key: 'outline', label: 'Outline row', variant: 'outline' },
		{ key: 'dot-ring', label: 'Ring dot', dot: 'ring' },
		{ key: 'dot-filled', label: 'Filled dot', dot: 'filled' },
		{ key: 'unread', label: 'Unread thread', status: 'unread' },
		{
			key: 'long',
			label: 'A very long label that has to truncate with an ellipsis',
			icon: 'settings',
		},
	],
} as const

/**
 * Nav menu case: four links (the third marked new, the fourth updated) on a
 * 240px column; the active route follows a click. The links are
 * `rel="external"`: the Explorer's router leaves them alone (it would otherwise
 * mark every anchor to the current page and follow a click).
 */
export const navWidth = 240
export const navInitial = '/inbox'
export const navItems = [
	{ href: '/overview', label: 'Overview', icon: 'home' },
	{ href: '/inbox', label: 'Inbox', icon: 'inbox' },
	{ href: '/projects', label: 'Projects', icon: 'folder', isNew: true },
	{ href: '/alerts', label: 'Alerts', icon: 'bell', isUpdated: true },
] as const
