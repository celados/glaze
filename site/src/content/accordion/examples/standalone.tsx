import {
	Accordion,
	AccordionHeader,
	AccordionItem,
	AccordionPanel,
	AccordionTrigger,
} from '@celados/glaze/accordion'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	// A 120px row with the item centered in it, so the frame keeps its height
	// while the panel closes.
	column: {
		display: 'flex',
		alignItems: 'center',
		width: 288,
		maxWidth: '100%',
		minHeight: 120,
	},
})

export default function AccordionStandalone() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Accordion defaultValue={['item-1']}>
				<AccordionItem value="item-1">
					<AccordionHeader>
						<AccordionTrigger label="What is this component?" />
					</AccordionHeader>
					<AccordionPanel>
						A collapsible accordion with animated expand/collapse and
						spring-animated chevron.
					</AccordionPanel>
				</AccordionItem>
			</Accordion>
		</div>
	)
}
