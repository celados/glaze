import {
	Accordion,
	AccordionHeader,
	AccordionItem,
	AccordionPanel,
	AccordionTrigger,
} from '@celados/glaze/accordion'
import * as stylex from '@stylexjs/stylex'
import { For, Show } from 'solid-js'

import type { Playground, PlaygroundValues } from '../types'

// FF's accordion playground (lib/docs/playgrounds/accordion.tsx): how many
// items open at once, and what an open one tints. "One or none" is
// `collapsible` on a single accordion, so it reads as one control.

const s = stylex.create({
	stage: {
		display: 'flex',
		justifyContent: 'center',
		width: '100%',
		paddingBlock: 40,
		paddingInline: { default: 16, '@media (min-width: 640px)': 24 },
		boxSizing: 'border-box',
	},
	column: { width: 288, maxWidth: '100%' },
})

const items = [
	{
		value: 'item-1',
		title: 'What is Fluid Functionalism?',
		content:
			'A design philosophy where every animation serves a functional purpose — motion is information, not decoration.',
	},
	{
		value: 'item-2',
		title: 'How does fluid hover work?',
		content:
			'The closest item to your cursor is highlighted before you click, reducing targeting errors.',
	},
	{
		value: 'item-3',
		title: 'Why spring physics?',
		content:
			'Springs respond naturally to interruption — if a user reverses mid-transition, the animation adapts.',
	},
	{
		value: 'item-4',
		title: 'Does it follow my theme?',
		content:
			'Yes. Your brand, gray, shape and size themes apply automatically.',
	},
]

function AccordionPlayground(props: { values: PlaygroundValues }) {
	const multiple = () => props.values.expand === 'any'
	return (
		<div {...stylex.props(s.stage)}>
			<div {...stylex.props(s.column)}>
				{/* Remounted when the mode flips: an uncontrolled root keeps its first value. */}
				<Show when={String(props.values.expand)} keyed>
					{(_mode) => (
						<Accordion
							multiple={multiple()}
							collapsible={props.values.expand !== 'one'}
							highlight={props.values.highlight ? 'item' : 'trigger'}
							defaultValue={['item-1']}
						>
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
					)}
				</Show>
			</div>
		</div>
	)
}

function code(values: PlaygroundValues) {
	const props = [
		...(values.expand === 'any' ? ['multiple'] : []),
		...(values.expand === 'one' ? ['collapsible={false}'] : []),
		...(values.highlight ? [] : ['highlight="trigger"']),
		"defaultValue={['item-1']}",
	].join(' ')
	return `import {
	Accordion,
	AccordionHeader,
	AccordionItem,
	AccordionPanel,
	AccordionTrigger,
} from '@celados/glaze/accordion'
import { For } from 'solid-js'

<Accordion ${props}>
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
</Accordion>`
}

export default {
	Component: AccordionPlayground,
	controls: [
		{
			key: 'expand',
			label: 'Expand',
			options: [
				{ value: 'one', label: 'One at a time' },
				{ value: 'oneOrNone', label: 'One or none' },
				{ value: 'any', label: 'Any number' },
			],
		},
		{ key: 'highlight', label: 'Highlight expanded', toggle: true },
	],
	initial: { expand: 'oneOrNone', highlight: true },
	code,
	stage: { padding: 'none', height: 420, align: 'top' },
} satisfies Playground
