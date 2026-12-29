// Ported from vercel-labs/ui apps/docs/app/sink/tiles/overlays.tsx §15 (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0): a vertical NavigationMenu in a sidebar. The section triggers carry a glyph and a
// trailing chevron, which Glaze's styled trigger (label only) does not take: they are UI SDK's
// trigger part wearing Glaze's trigger look. The top-level links wear the same look, so every
// row of the rail shares one rhythm (Glaze's link row is laid out for a panel, with a
// description row). Everything else is Glaze's NavigationMenu.
import type { IconComponent } from '@celados/glaze/primitives/icon'

import {
	IconChartSpline,
	IconChevronRight,
	IconFolder,
	IconHome,
	IconRocket,
	IconSettings,
	IconUsers,
} from '@celados/glaze/icons'
import {
	NavigationMenu,
	NavigationMenuContent,
	NavigationMenuItem,
	NavigationMenuLink,
	NavigationMenuList,
	NavigationMenuViewport,
} from '@celados/glaze/navigation-menu'
import { navigationMenuStyle } from '@celados/glaze/stylex/navigation-menu'
import { surface } from '@celados/glaze/stylex/surface'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	size,
	typography,
} from '@celados/glaze/tokens.stylex'
import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import {
	NavigationMenuLink as RailLink,
	NavigationMenuTrigger,
} from '@ui-sdk/solid/navigation-menu'
import { createSignal, For } from 'solid-js'

import { Avatar } from './shared'

type SideEntry = { name: string; detail: string }

const sideProjects: SideEntry[] = [
	{ name: 'storefront', detail: 'Production · 3 regions' },
	{ name: 'inventory-sync', detail: 'Cron · every 5 min' },
	{ name: 'partner-portal', detail: 'Preview · pr-77' },
	{ name: 'data-warehouse', detail: 'Paused' },
]

const sideDeploys: SideEntry[] = [
	{ name: 'Production', detail: 'Live since 08:14' },
	{ name: 'Preview', detail: '11 open branches' },
	{ name: 'Rollbacks', detail: 'Last one Tuesday' },
]

const sideTeam: SideEntry[] = [
	{ name: 'Members', detail: '14 people' },
	{ name: 'Roles and access', detail: '4 roles' },
	{ name: 'Invitations', detail: '3 pending' },
]

type TopLink = { kind: 'link'; id: string; label: string; icon: IconComponent }
type Section = {
	kind: 'section'
	value: string
	label: string
	icon: IconComponent
	items: SideEntry[]
}

const entries: (TopLink | Section)[] = [
	{ kind: 'link', id: 'overview', label: 'Overview', icon: IconHome },
	{
		kind: 'section',
		value: 'projects',
		label: 'Projects',
		icon: IconFolder,
		items: sideProjects,
	},
	{
		kind: 'section',
		value: 'deploys',
		label: 'Deployments',
		icon: IconRocket,
		items: sideDeploys,
	},
	{
		kind: 'section',
		value: 'team',
		label: 'Team',
		icon: IconUsers,
		items: sideTeam,
	},
	{ kind: 'link', id: 'usage', label: 'Usage', icon: IconChartSpline },
	{ kind: 'link', id: 'settings', label: 'Settings', icon: IconSettings },
]

const current = ':is([data-current])'

const s = stylex.create({
	side: {
		display: 'flex',
		flexDirection: 'column',
		boxSizing: 'border-box',
		width: '100%',
		maxWidth: 236,
		height: '100%',
		maxHeight: 480,
		padding: 10,
		borderRadius: shape.panel,
	},
	ws: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		marginBottom: 10,
		paddingBlock: '8px 16px',
		paddingInline: 10,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
		lineHeight: 1.3,
	},
	wsName: {
		fontSize: typography.fontSize7,
		fontVariationSettings: font.semibold,
		letterSpacing: '-0.01em',
		lineHeight: 1.1,
	},
	muted: { fontSize: typography.fontSize3, color: colors.mutedForeground },
	nav: { flex: 1 },
	trigger: {
		width: '100%',
		gap: size.gap,
		textAlign: 'start',
		backgroundColor: { default: 'transparent', [current]: colors.active },
		color: { default: null, [current]: colors.foreground },
	},
	triggerIcon: {
		display: 'flex',
		color: {
			default: colors.mutedForeground,
			':is([data-open] *, [data-current] *)': brand.accent,
		},
	},
	glyph: { display: 'block', width: size.icon, height: size.icon },
	caret: {
		display: 'block',
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
		marginInlineStart: 'auto',
		color: colors.mutedForeground,
		translate: { default: '0 0', ':is([data-open] > *)': '2px 0' },
		transitionProperty: 'translate',
		transitionDuration: motion.moderateDuration,
		transitionTimingFunction: 'ease-out',
	},
	panel: { width: 248 },
	panelTitle: {
		margin: 0,
		paddingBlock: '6px 4px',
		paddingInline: 10,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	user: {
		display: 'flex',
		alignItems: 'center',
		gap: 10,
		marginTop: 'auto',
		paddingBlock: '12px 4px',
		paddingInline: 8,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	userText: { display: 'flex', flexDirection: 'column', lineHeight: 1.3 },
	userName: {
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
	},
})

/** Up and Down move through the sidebar; a section opens its panel beside it. */
export default function Sidebar() {
	const [active, setActive] = createSignal('overview')
	const go = (id: string) => (event: MouseEvent) => {
		event.preventDefault()
		setActive(id)
	}
	const look = navigationMenuStyle()

	return (
		<div {...surface({ level: 2 }, s.side)}>
			<div {...stylex.attrs(s.ws)}>
				<span {...stylex.attrs(s.wsName)}>Northwind</span>
				<span {...stylex.attrs(s.muted)}>Pro workspace</span>
			</div>
			<NavigationMenu
				aria-label="Workspace"
				orientation="vertical"
				delay={120}
				styles={s.nav}
			>
				<NavigationMenuList>
					<For each={entries}>
						{(entry) =>
							entry.kind === 'link' ? (
								<SideLink link={entry} active={active()} go={go} look={look} />
							) : (
								<SideSection
									section={entry}
									active={active()}
									go={go}
									look={look}
								/>
							)
						}
					</For>
				</NavigationMenuList>
				<NavigationMenuViewport
					sideOffset={12}
					align="start"
					collisionPadding={12}
				/>
			</NavigationMenu>
			<div {...stylex.attrs(s.user)}>
				<Avatar initials="DA" />
				<span {...stylex.attrs(s.userText)}>
					<span {...stylex.attrs(s.userName)}>Diego Alvarez</span>
					<span {...stylex.attrs(s.muted)}>Owner</span>
				</span>
			</div>
		</div>
	)
}

function SideLink(props: {
	link: TopLink
	active: string
	go: (id: string) => (event: MouseEvent) => void
	look: ReturnType<typeof navigationMenuStyle>
}) {
	const Icon = dynamic(() => props.link.icon)
	return (
		<NavigationMenuItem>
			<RailLink
				{...props.look.trigger(s.trigger)}
				href={`#${props.link.id}`}
				current={props.active === props.link.id}
				onClick={props.go(props.link.id)}
			>
				<span {...stylex.attrs(s.triggerIcon)}>
					<Icon aria-hidden="true" {...stylex.attrs(s.glyph)} />
				</span>
				{props.link.label}
			</RailLink>
		</NavigationMenuItem>
	)
}

function SideSection(props: {
	section: Section
	active: string
	go: (id: string) => (event: MouseEvent) => void
	look: ReturnType<typeof navigationMenuStyle>
}) {
	const Icon = dynamic(() => props.section.icon)
	return (
		<NavigationMenuItem value={props.section.value}>
			<NavigationMenuTrigger
				{...props.look.trigger(s.trigger)}
				data-current={
					props.section.items.some((item) => item.name === props.active)
						? ''
						: undefined
				}
			>
				<span {...stylex.attrs(s.triggerIcon)}>
					<Icon aria-hidden="true" {...stylex.attrs(s.glyph)} />
				</span>
				{props.section.label}
				<IconChevronRight aria-hidden="true" {...stylex.attrs(s.caret)} />
			</NavigationMenuTrigger>
			<NavigationMenuContent styles={s.panel}>
				<p {...stylex.attrs(s.panelTitle)}>{props.section.label}</p>
				<For each={props.section.items}>
					{(item) => (
						<NavigationMenuLink
							href={`#${item.name}`}
							label={item.name}
							description={item.detail}
							current={props.active === item.name}
							onClick={props.go(item.name)}
						/>
					)}
				</For>
			</NavigationMenuContent>
		</NavigationMenuItem>
	)
}
