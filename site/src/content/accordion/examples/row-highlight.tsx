import {
	Accordion,
	AccordionHeader,
	AccordionItem,
	AccordionPanel,
	AccordionTrigger,
} from '@celados/glaze/accordion'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	column: { width: 288, maxWidth: '100%' },
})

const items = [
	{
		value: 'item-1',
		title: 'Expanded, but not tinted',
		content: 'The panel reads as part of the page rather than a filled block.',
	},
	{
		value: 'item-2',
		title: 'Hover any row',
		content: 'The fill follows your cursor instead of marking a state.',
	},
	{
		value: 'item-3',
		title: 'Compare with the sections above',
		content: 'Those hold a block across the row and its panel while open.',
	},
]

export default function AccordionRowHighlight() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Accordion defaultValue={['item-1']} highlight="trigger">
				<For each={items}>
					{(item) => (
						<AccordionItem value={item.value}>
							<AccordionHeader>
								<AccordionTrigger label={item.title} />
							</AccordionHeader>
							<AccordionPanel>{item.content}</AccordionPanel>
						</AccordionItem>
					)}
				</For>
			</Accordion>
		</div>
	)
}
