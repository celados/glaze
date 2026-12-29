import { createSignal, For } from 'solid-js'

import {
	SidebarContent,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupHeader,
	SidebarGroupLabel,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarMenuSub,
	SidebarMenuSubButton,
	SidebarMenuSubItem,
} from '~/patterns/blocks/sidebar'

import {
	sidebarWikiPrivate,
	sidebarWikiRecent,
	sidebarWikiShared,
} from './demo-data'
import {
	DemoHeader,
	DemoRailShell,
	icons,
	RowChevron,
	rowMarker,
} from './demo-parts'

type Branch = (typeof sidebarWikiPrivate)[number]

// Nesting: one wiki, three sections, one per state. Private is folded to its
// label, Shared is open with its branches closed, Recent is open down to level
// 2. A parent row only expands and collapses its sub-tree; the current page is
// the selected child alone.

export default function Nesting() {
	const [open, setOpen] = createSignal<Record<string, boolean>>({
		Today: true,
		Yesterday: true,
	})
	const [current, setCurrent] = createSignal('')
	const branch = (item: Branch) => (
		<SidebarMenuItem>
			<SidebarMenuButton
				icon={icons[item.icon]}
				styles={rowMarker}
				onClick={() =>
					setOpen((prev) => ({ ...prev, [item.label]: !prev[item.label] }))
				}
				aria-expanded={open()[item.label] ? 'true' : 'false'}
				label={item.label}
				trailing={<RowChevron open={!!open()[item.label]} />}
			/>
			<SidebarMenuSub open={!!open()[item.label]}>
				<For each={item.children}>
					{(child) => (
						<SidebarMenuSubItem>
							<SidebarMenuSubButton
								href="#"
								icon={icons[child.icon]}
								isActive={child.label === current()}
								onClick={(event: MouseEvent) => {
									event.preventDefault()
									setCurrent(child.label)
								}}
							>
								{child.label}
							</SidebarMenuSubButton>
						</SidebarMenuSubItem>
					)}
				</For>
			</SidebarMenuSub>
		</SidebarMenuItem>
	)
	const section = (
		label: string,
		branches: readonly Branch[],
		defaultOpen = true,
	) => (
		<SidebarGroup collapsible defaultOpen={defaultOpen}>
			<SidebarGroupHeader>
				<SidebarGroupLabel>{label}</SidebarGroupLabel>
			</SidebarGroupHeader>
			<SidebarGroupContent>
				<SidebarMenu>
					<For each={branches}>{branch}</For>
				</SidebarMenu>
			</SidebarGroupContent>
		</SidebarGroup>
	)
	return (
		<DemoRailShell>
			<DemoHeader />
			<SidebarContent>
				{section('Private', sidebarWikiPrivate, false)}
				{section('Shared', sidebarWikiShared)}
				{section('Recent', sidebarWikiRecent)}
			</SidebarContent>
		</DemoRailShell>
	)
}
