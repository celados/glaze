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
		title: 'Getting Started',
		content:
			'Install the component and import it into your project. The accordion supports both single and multiple expand modes.',
	},
	{
		value: 'item-2',
		title: 'Styling',
		content:
			'The component integrates with the shape system for rounded, pill or sharp border-radius variants. All animations use spring physics.',
	},
	{
		value: 'item-3',
		title: 'Accessibility',
		content:
			"Built on UI SDK's Accordion with WAI-ARIA attributes, keyboard navigation, and focus management.",
	},
	{
		value: 'item-4',
		title: 'Animation',
		content:
			'Smooth height transitions and spring-animated chevron rotation. The fluid hover background tracks your cursor.',
	},
]

export default function AccordionSingle() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Accordion defaultValue={['item-1']}>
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
