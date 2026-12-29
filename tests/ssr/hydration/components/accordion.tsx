import {
	Accordion,
	AccordionHeader,
	AccordionItem,
	AccordionPanel,
	AccordionTrigger,
} from '../../../../src/components/accordion'

export const claim = '[data-slot]'

/*
 * Accordion (UI SDK): one item open by default between two closed ones, and a
 * `hiddenUntilFound` accordion whose closed panel stays in the server HTML,
 * findable.
 */
export function Fixture() {
	return (
		<>
			<section data-testid="accordion-default">
				<Accordion defaultValue={['b']}>
					<AccordionItem value="a">
						<AccordionHeader>
							<AccordionTrigger label="Alpha question" />
						</AccordionHeader>
						<AccordionPanel>Alpha answer</AccordionPanel>
					</AccordionItem>
					<AccordionItem value="b">
						<AccordionHeader>
							<AccordionTrigger label="Beta question" />
						</AccordionHeader>
						<AccordionPanel>Beta answer</AccordionPanel>
					</AccordionItem>
					<AccordionItem value="c">
						<AccordionHeader>
							<AccordionTrigger label="Gamma question" />
						</AccordionHeader>
						<AccordionPanel>Gamma answer</AccordionPanel>
					</AccordionItem>
				</Accordion>
			</section>
			<section data-testid="accordion-findable">
				<Accordion hiddenUntilFound>
					<AccordionItem value="found">
						<AccordionHeader>
							<AccordionTrigger label="Findable question" />
						</AccordionHeader>
						<AccordionPanel>Findable answer</AccordionPanel>
					</AccordionItem>
				</Accordion>
			</section>
		</>
	)
}
