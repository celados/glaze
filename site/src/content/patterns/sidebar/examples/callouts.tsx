import {
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupHeader,
	SidebarGroupLabel,
	SidebarMenu,
} from '~/patterns/blocks/sidebar'

import { RestockingCalloutStack } from './demo-callouts'
import { DemoHeader, DemoRailShell, ThreadRows, UserFooter } from './demo-parts'

// Callouts: the footer pile as its own subject. Hovering fans the inline pile
// out, dismissing the front card promotes the next, and each card keeps its
// own step of the brand-blue ladder. Emptying the pile brings it back a beat
// later.

function StackedCallouts(props: { variant: 'inline' | 'banner' }) {
	return (
		<DemoRailShell square>
			<DemoHeader />
			<SidebarContent>
				<SidebarGroup>
					<SidebarGroupHeader>
						<SidebarGroupLabel>Threads</SidebarGroupLabel>
					</SidebarGroupHeader>
					<SidebarGroupContent>
						<SidebarMenu>
							<ThreadRows count={3} />
						</SidebarMenu>
					</SidebarGroupContent>
				</SidebarGroup>
			</SidebarContent>
			<SidebarFooter>
				<RestockingCalloutStack variant={props.variant} />
				<UserFooter />
			</SidebarFooter>
		</DemoRailShell>
	)
}

export default function CalloutsStackedInlines() {
	return <StackedCallouts variant="inline" />
}

export function CalloutsStackedBanners() {
	return <StackedCallouts variant="banner" />
}
