import { IconBell, IconImages, IconInbox, IconPlus } from '@celados/glaze/icons'
import { createSignal, For } from 'solid-js'

import {
	Sidebar,
	SidebarContent,
	SidebarGroup,
	SidebarGroupContent,
	SidebarInset,
	SidebarMenu,
	SidebarMenuAction,
	SidebarMenuBadge,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarMenuSub,
	SidebarMenuSubButton,
	SidebarMenuSubItem,
	SidebarProvider,
} from '../../patterns/blocks/sidebar'

/**
 * App-shaped navigation rows: each `SidebarMenuButton` takes an `icon`, an
 * `isActive` that follows the page, and a function-form `render` that returns
 * the link (#278, #280). The rows must render, follow the page and light up on
 * hover with no Solid dev diagnostics (tests/storybook/sidebar-current-row.spec.ts).
 */
export function SidebarRowsProbe() {
	const [page, setPage] = createSignal('library')
	const rows = [
		{ id: 'library', label: 'Library', icon: IconImages },
		{ id: 'inbox', label: 'Inbox', icon: IconInbox },
		{ id: 'alerts', label: 'Alerts', icon: IconBell },
	]
	return (
		<SidebarProvider persist={false} width="232px">
			<Sidebar>
				<SidebarContent>
					<SidebarGroup>
						<SidebarGroupContent>
							<SidebarMenu>
								<For each={rows}>
									{(row) => (
										<SidebarMenuItem>
											<SidebarMenuButton
												icon={row.icon}
												isActive={page() === row.id}
												render={(props) => (
													<a
														{...props}
														href={`#${row.id}`}
														onClick={(event) => {
															event.preventDefault()
															setPage(row.id)
														}}
													/>
												)}
												label={row.label}
											/>
										</SidebarMenuItem>
									)}
								</For>
							</SidebarMenu>
						</SidebarGroupContent>
					</SidebarGroup>
				</SidebarContent>
			</Sidebar>
			<SidebarInset>
				<p data-testid="page">{page()}</p>
			</SidebarInset>
		</SidebarProvider>
	)
}

/**
 * One row of every height (sm, default, lg; sub sm and md), each with a badge
 * and an action: both center on their own row (`--row-h`), FF 070868b.
 */
export function SidebarRowHeightsProbe() {
	const sizes = ['sm', 'default', 'lg'] as const
	return (
		<SidebarProvider persist={false} width="232px">
			<Sidebar>
				<SidebarContent>
					<SidebarGroup>
						<SidebarGroupContent>
							<SidebarMenu>
								<For each={sizes}>
									{(size) => (
										<SidebarMenuItem data-key={size}>
											<SidebarMenuButton
												icon={IconInbox}
												size={size}
												label={`Row ${size}`}
											/>
											<SidebarMenuAction
												icon={IconPlus}
												aria-label={`Add ${size}`}
											/>
											<SidebarMenuBadge data-testid="badge">3</SidebarMenuBadge>
										</SidebarMenuItem>
									)}
								</For>
								<SidebarMenuItem>
									<SidebarMenuButton icon={IconImages} label="Parent" />
									<SidebarMenuSub open>
										<For each={['sm', 'md'] as const}>
											{(size) => (
												<SidebarMenuSubItem data-key={`sub-${size}`}>
													<SidebarMenuSubButton href="#" size={size}>
														{`Sub ${size}`}
													</SidebarMenuSubButton>
													<SidebarMenuAction
														icon={IconPlus}
														aria-label={`Add sub ${size}`}
													/>
													<SidebarMenuBadge data-testid="badge">
														5
													</SidebarMenuBadge>
												</SidebarMenuSubItem>
											)}
										</For>
									</SidebarMenuSub>
								</SidebarMenuItem>
							</SidebarMenu>
						</SidebarGroupContent>
					</SidebarGroup>
				</SidebarContent>
			</Sidebar>
		</SidebarProvider>
	)
}
