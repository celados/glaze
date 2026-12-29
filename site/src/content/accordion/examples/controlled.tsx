import {
	Accordion,
	AccordionHeader,
	AccordionItem,
	AccordionPanel,
	AccordionTrigger,
} from '@celados/glaze/accordion'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: 288,
		maxWidth: '100%',
	},
	log: { margin: 0, color: colors.mutedForeground },
})

const items = [
	{
		value: 'shipping',
		title: 'Shipping',
		content: 'Ships in 2 to 4 business days.',
	},
	{
		value: 'returns',
		title: 'Returns',
		content: 'Free returns within 30 days.',
	},
	{
		value: 'warranty',
		title: 'Warranty',
		content: 'Two years, parts and labor.',
	},
]

export default function AccordionControlled() {
	const [open, setOpen] = createSignal<string[]>(['returns'])
	return (
		<div {...stylex.props(s.column)}>
			<Accordion multiple value={open()} onValueChange={setOpen}>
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
			<p {...stylex.props(s.log)}>Open: {open().join(', ') || 'none'}</p>
		</div>
	)
}
