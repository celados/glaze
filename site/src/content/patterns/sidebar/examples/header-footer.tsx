import * as stylex from '@stylexjs/stylex'
import { For, Show } from 'solid-js'

import {
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupHeader,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from '~/patterns/blocks/sidebar'

import { RestockingCallout } from './demo-callouts'
import {
	sidebarAiCallout,
	sidebarAiThreads,
	sidebarAiWorkspace,
	sidebarHeaderFooter,
} from './demo-data'
import {
	ActionRow,
	DemoRailShell,
	HeaderIconButton,
	icons,
	s,
	SearchField,
	UserFooter,
	WorkspaceHeader,
} from './demo-parts'

// Header & footer: the two ends of the rail, stacked vertically (every element
// on its own full-width row) or packed horizontally into icon buttons beside
// the brand and user rows.

function HeaderFooter(props: { stack: 'vertical' | 'horizontal' }) {
	const vertical = () => props.stack === 'vertical'
	return (
		<DemoRailShell square>
			<SidebarHeader>
				<Show
					when={vertical()}
					fallback={
						<div {...stylex.attrs(s.row)}>
							<div {...stylex.attrs(s.grow)}>
								<WorkspaceHeader name={sidebarAiWorkspace} tile="A" menu />
							</div>
							<HeaderIconButton
								icon={icons.search}
								label="Search"
								shortcut={sidebarHeaderFooter.searchShortcut}
								side="bottom"
							/>
							<HeaderIconButton
								icon={icons.plus}
								label={sidebarHeaderFooter.newThread.label}
								shortcut={sidebarHeaderFooter.newThread.shortcut}
								side="bottom"
							/>
						</div>
					}
				>
					<WorkspaceHeader name={sidebarAiWorkspace} tile="A" menu />
					{/* Search and the action rows are ONE block: the field reads as the
					    list's first row. */}
					<div {...stylex.attrs(s.stack)}>
						<SearchField />
						<SidebarMenu aria-label="Header actions">
							<ActionRow
								icon={icons.plus}
								label={sidebarHeaderFooter.newThread.label}
								shortcut={sidebarHeaderFooter.newThread.shortcut}
							/>
						</SidebarMenu>
					</div>
				</Show>
			</SidebarHeader>
			<SidebarContent>
				<SidebarGroup>
					<SidebarGroupHeader>
						<SidebarGroupLabel>Threads</SidebarGroupLabel>
					</SidebarGroupHeader>
					<SidebarGroupContent>
						<SidebarMenu>
							<For each={sidebarAiThreads.slice(0, 3)}>
								{(thread) => (
									<SidebarMenuItem>
										<SidebarMenuButton
											status={thread.status}
											label={thread.label}
										/>
									</SidebarMenuItem>
								)}
							</For>
						</SidebarMenu>
					</SidebarGroupContent>
				</SidebarGroup>
			</SidebarContent>
			<SidebarFooter>
				<Show
					when={vertical()}
					fallback={
						<>
							<RestockingCallout
								variant="inline"
								content={{
									title: sidebarAiCallout.title,
									description: sidebarAiCallout.icon,
									icon: 'brain',
								}}
								label={`${sidebarAiCallout.title} — ${sidebarAiCallout.media}`}
							/>
							<div {...stylex.attrs(s.row)}>
								<div {...stylex.attrs(s.grow)}>
									<UserFooter />
								</div>
								<HeaderIconButton
									icon={icons.settings}
									label="Settings"
									side="top"
								/>
							</div>
						</>
					}
				>
					{/* Actions stack above the user row, so identity stays anchored to
					    the outer edge, mirroring the brand row up top. */}
					<SidebarMenu aria-label="Footer actions">
						<For each={sidebarHeaderFooter.footerRows}>
							{(row) => (
								<SidebarMenuItem>
									<SidebarMenuButton icon={icons[row.icon]} label={row.label} />
								</SidebarMenuItem>
							)}
						</For>
					</SidebarMenu>
					<UserFooter />
				</Show>
			</SidebarFooter>
		</DemoRailShell>
	)
}

export default function HeaderFooterVertical() {
	return <HeaderFooter stack="vertical" />
}

export function HeaderFooterHorizontal() {
	return <HeaderFooter stack="horizontal" />
}
