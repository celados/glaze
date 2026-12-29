import type { PendingCase } from '../pending-case'

import {
	Accordion,
	AccordionHeader,
	AccordionItem,
	AccordionPanel,
	AccordionTrigger,
} from '../../../src/components/accordion'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'accordion',
		resolved: ['beta'],
		next: ['alpha'],
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<Accordion value={value()}>
						<AccordionItem value="alpha">
							<AccordionHeader>
								<AccordionTrigger label="Alpha" />
							</AccordionHeader>
							<AccordionPanel>Alpha panel</AccordionPanel>
						</AccordionItem>
						<AccordionItem value="beta">
							<AccordionHeader>
								<AccordionTrigger label="Beta" />
							</AccordionHeader>
							<AccordionPanel>Beta panel</AccordionPanel>
						</AccordionItem>
					</Accordion>
				</div>
			)
		},
	}),
]
