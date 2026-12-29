import { Menu, MenuContent, MenuItem, MenuTrigger } from '@celados/glaze/menu'
import { For } from 'solid-js'

import {
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupAction,
	SidebarGroupActions,
	SidebarGroupContent,
	SidebarGroupHeader,
	SidebarGroupLabel,
	SidebarMenu,
	SidebarMenuAction,
	SidebarMenuActions,
	SidebarMenuBadge,
	SidebarMenuButton,
	SidebarMenuItem,
} from '~/patterns/blocks/sidebar'

import { sidebarAiThreads } from './demo-data'
import {
	createSpotlight,
	DemoHeader,
	DemoRailShell,
	icons,
	s,
	Tip,
	UserFooter,
} from './demo-parts'

// Actions & badges: status dots, counts and the hover-revealed action cluster
// on every thread, under a section label that collapses its rows and carries
// its own actions. One row wears the hovered state as the subject until the
// visitor's pointer takes over; its Branch tooltip is pinned open.

const SPOTLIGHT = 3

export default function ActionsBadges() {
	const spotlight = createSpotlight()
	return (
		<div {...spotlight.props}>
			<DemoRailShell>
				<DemoHeader />
				<SidebarContent>
					<SidebarGroup collapsible>
						<SidebarGroupHeader>
							<SidebarGroupLabel>Threads</SidebarGroupLabel>
							<SidebarGroupActions>
								<Tip
									content="New thread"
									render={(trigger) => (
										<SidebarGroupAction
											{...trigger}
											icon={icons.plus}
											aria-label="New thread"
										/>
									)}
								/>
								<Tip
									content="Filter threads"
									render={(trigger) => (
										<SidebarGroupAction
											{...trigger}
											icon={icons['sliders-horizontal']}
											aria-label="Filter threads"
										/>
									)}
								/>
							</SidebarGroupActions>
						</SidebarGroupHeader>
						<SidebarGroupContent>
							<SidebarMenu>
								<For each={sidebarAiThreads}>
									{(thread, index) => {
										const pinned = () =>
											spotlight.held() && index() === SPOTLIGHT
										return (
											<SidebarMenuItem>
												{/* "active" implies the current row: shown as "unread" (the
												    same filled dot) so no page reads as selected. */}
												<SidebarMenuButton
													status={
														thread.status === 'active'
															? 'unread'
															: thread.status
													}
													styles={pinned() ? s.pinnedRow : undefined}
													label={thread.label}
												/>
												<SidebarMenuBadge>{thread.badge}</SidebarMenuBadge>
												<SidebarMenuActions
													showOnHover
													styles={pinned() ? s.pinnedActions : undefined}
												>
													<Tip
														content="Branch thread"
														open={pinned() || undefined}
														render={(trigger) => (
															<SidebarMenuAction
																{...trigger}
																icon={icons['corner-down-right']}
																aria-label="Branch thread"
																styles={pinned() ? s.pinnedAction : undefined}
															/>
														)}
													/>
													<Tip
														content="Share thread"
														render={(trigger) => (
															<SidebarMenuAction
																{...trigger}
																icon={icons.link}
																aria-label="Share thread"
															/>
														)}
													/>
													{/* A dropdown trigger goes without a tooltip, like every
													    other one in the sidebar. */}
													<Menu>
														<MenuTrigger
															render={(trigger) => (
																<SidebarMenuAction
																	{...trigger}
																	icon={icons['more-vertical']}
																	aria-label="More options"
																/>
															)}
														/>
														<MenuContent>
															<MenuItem icon={icons.pencil} label="Rename" />
															<MenuItem icon={icons.x} label="Delete" />
														</MenuContent>
													</Menu>
												</SidebarMenuActions>
											</SidebarMenuItem>
										)
									}}
								</For>
							</SidebarMenu>
						</SidebarGroupContent>
					</SidebarGroup>
				</SidebarContent>
				<SidebarFooter>
					<UserFooter />
				</SidebarFooter>
			</DemoRailShell>
		</div>
	)
}
