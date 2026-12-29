import {
	Collapsible,
	CollapsiblePanel,
	CollapsibleTrigger,
} from '../../../../src/components/collapsible'

export const claim = '[data-slot^="collapsible"]'

export function Fixture() {
	return (
		<>
			<Collapsible>
				<CollapsibleTrigger label="Closed disclosure" />
				<CollapsiblePanel>Rendered on open.</CollapsiblePanel>
			</Collapsible>
			<Collapsible defaultOpen>
				<CollapsibleTrigger label="Open disclosure" />
				<CollapsiblePanel>Disclosed by the server.</CollapsiblePanel>
			</Collapsible>
			<Collapsible>
				<CollapsibleTrigger label="Findable disclosure" />
				<CollapsiblePanel hiddenUntilFound>
					Cardamom and sea salt.
				</CollapsiblePanel>
			</Collapsible>
		</>
	)
}
