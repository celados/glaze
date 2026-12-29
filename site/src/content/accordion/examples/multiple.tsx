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
		title: 'First Section',
		content: 'Multiple items can be expanded at the same time.',
	},
	{
		value: 'item-2',
		title: 'Second Section',
		content: 'Click any trigger to expand or collapse independently.',
	},
	{
		value: 'item-3',
		title: 'Third Section',
		content: 'Each item operates independently in multiple mode.',
	},
]

export default function AccordionMultiple() {
	return (
		<div {...stylex.props(s.column)}>
			<Accordion multiple defaultValue={['item-1', 'item-3']}>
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
