import {
	IconBell,
	IconFolder,
	IconImages,
	IconInbox,
} from '@celados/glaze/icons'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onSettled } from 'solid-js'

import {
	Sidebar,
	SidebarContent,
	SidebarGroup,
	SidebarGroupContent,
	SidebarInset,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarMenuSub,
	SidebarMenuSubButton,
	SidebarMenuSubItem,
	SidebarProvider,
	SidebarTrigger,
	type SidebarSide,
} from '../../patterns/blocks/sidebar'

const s = stylex.create({
	topbar: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		height: 48,
		paddingInline: 8,
	},
	body: {
		paddingInline: 16,
		color: colors.mutedForeground,
		fontSize: size.text,
	},
})

/** The `SidebarInset` breakpoint probe's controls. */
export type SidebarInsetProbeArgs = {
	/** The provider's drawer breakpoint (standard: 640, 768, 1024, 1280). */
	mobileBreakpoint: number
	side: SidebarSide
}

const rows = [
	{ id: 'library', label: 'Library', icon: IconImages },
	{ id: 'inbox', label: 'Inbox', icon: IconInbox },
	{ id: 'alerts', label: 'Alerts', icon: IconBell },
]
const projects = ['Design system', 'Marketing site']

/**
 * A full-page app shell with an `inset` sidebar. At and above
 * `mobileBreakpoint` the page is the raised card beside the rail (#340); below
 * it the rail is a drawer and the page is the plain full-bleed main (no
 * margin, radius or shadow). The rows are an app's navigation: the current
 * page follows a pick, and "Projects" only opens its sub-tree, so the specs
 * can tell a leaf pick (closes the drawer) from a toggle (keeps it open).
 * `data-ready` marks the mount for tests.
 */
export function SidebarInsetProbe(props: SidebarInsetProbeArgs) {
	const [ready, setReady] = createSignal(false)
	const [page, setPage] = createSignal('library')
	const [projectsOpen, setProjectsOpen] = createSignal(false)
	onSettled(() => {
		setReady(true)
	})
	return (
		<div data-ready={ready() ? '' : undefined}>
			<SidebarProvider
				persist={false}
				mobileBreakpoint={props.mobileBreakpoint}
			>
				<Sidebar variant="inset" side={props.side}>
					<SidebarContent>
						<SidebarGroup>
							<SidebarGroupContent>
								<SidebarMenu>
									<For each={rows}>
										{(row) => (
											<SidebarMenuItem>
												<SidebarMenuButton
													icon={row.icon}
													label={row.label}
													isActive={page() === row.id}
													onClick={() => setPage(row.id)}
												/>
											</SidebarMenuItem>
										)}
									</For>
									<SidebarMenuItem>
										<SidebarMenuButton
											icon={IconFolder}
											label="Projects"
											aria-expanded={projectsOpen() ? 'true' : 'false'}
											onClick={() => setProjectsOpen((open) => !open)}
										/>
										<SidebarMenuSub open={projectsOpen()}>
											<For each={projects}>
												{(project) => (
													<SidebarMenuSubItem>
														<SidebarMenuSubButton
															href="#"
															isActive={page() === project}
															onClick={(event: MouseEvent) => {
																event.preventDefault()
																setPage(project)
															}}
														>
															{project}
														</SidebarMenuSubButton>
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
				<SidebarInset data-testid="inset">
					<header {...stylex.attrs(s.topbar)}>
						<SidebarTrigger />
					</header>
					<p {...stylex.attrs(s.body)} data-testid="page">
						{page()}
					</p>
					<p {...stylex.attrs(s.body)}>
						Below {props.mobileBreakpoint}px the page fills the screen.
					</p>
				</SidebarInset>
			</SidebarProvider>
		</div>
	)
}
