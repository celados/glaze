import { createSignal, untrack } from 'solid-js'

import {
	Sidebar,
	SidebarContent,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupHeader,
	SidebarGroupLabel,
	SidebarInset,
	SidebarMenu,
} from '~/patterns/blocks/sidebar'

import {
	createSpotlight,
	DemoHeader,
	DemoProvider,
	InsetTopbar,
	s,
	ShellFrame,
	ThreadRows,
} from './demo-parts'

// Resize, collapse & peek: the whole shell, since collapsing is about what the
// main region does with the space. Drag the rail to resize, click it (or the
// trigger, or press [) to collapse; collapsed, the sidebar peeks back as an
// overlay on hover or on click. The rail's tooltip is pinned open as the
// subject until the visitor's pointer takes over.

function CollapsePeek(props: {
	peek: 'hover' | 'click'
	defaultOpen: boolean
}) {
	const spotlight = createSpotlight()
	// The demo's opening state is read once, when it mounts.
	const [open, setOpen] = createSignal(untrack(() => props.defaultOpen))
	return (
		<div {...spotlight.props}>
			<ShellFrame square>
				<DemoProvider
					narrowWidth="11rem"
					peek={props.peek}
					open={open()}
					onOpenChange={setOpen}
				>
					<Sidebar
						variant="inset"
						styles={s.shell}
						// Pinned only while the rail exists to anchor it: never while
						// collapsed, and never against the visitor's own hover.
						railTooltipOpen={spotlight.held() && open() ? true : undefined}
					>
						<DemoHeader />
						<SidebarContent>
							<SidebarGroup>
								<SidebarGroupHeader>
									<SidebarGroupLabel>Threads</SidebarGroupLabel>
								</SidebarGroupHeader>
								<SidebarGroupContent>
									<SidebarMenu>
										<ThreadRows count={5} />
									</SidebarMenu>
								</SidebarGroupContent>
							</SidebarGroup>
						</SidebarContent>
					</Sidebar>
					<SidebarInset styles={s.inset}>
						<InsetTopbar />
					</SidebarInset>
				</DemoProvider>
			</ShellFrame>
		</div>
	)
}

export default function CollapseOnHover() {
	return <CollapsePeek peek="hover" defaultOpen />
}

export function CollapseOnClick() {
	return <CollapsePeek peek="click" defaultOpen={false} />
}
