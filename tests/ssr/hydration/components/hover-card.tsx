import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from '../../../../src/components/hover-card'

// The triggers only: UI SDK 0.1.0-beta.2 renders a card open by default on the
// server and replaces that node on the client (raw UI SDK too; backlog).
export const claim = '[data-slot="hover-card-trigger"]'

export function Fixture() {
	return (
		<>
			<HoverCard delay={0}>
				<HoverCardTrigger href="#closed-card">
					Closed card link
				</HoverCardTrigger>
				<HoverCardContent>Closed card preview</HoverCardContent>
			</HoverCard>
			<HoverCard defaultOpen>
				<HoverCardTrigger href="#open-card">Open card link</HoverCardTrigger>
				<HoverCardContent>Open card preview</HoverCardContent>
			</HoverCard>
		</>
	)
}
