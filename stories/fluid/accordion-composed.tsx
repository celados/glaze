import { IconChevronRight } from '@celados/glaze/icons'
import { accordionStyle } from '@celados/glaze/stylex/accordion'
import { toSolid } from '@celados/glaze/stylex/compose'
import * as stylex from '@stylexjs/stylex'
import {
	Accordion,
	AccordionHeader,
	AccordionItem,
	AccordionPanel,
	AccordionTrigger,
} from '@ui-sdk/solid/accordion'
import { For } from 'solid-js'

import {
	Accordion as GlazeAccordion,
	AccordionHeader as GlazeAccordionHeader,
	AccordionItem as GlazeAccordionItem,
	AccordionPanel as GlazeAccordionPanel,
	AccordionTrigger as GlazeAccordionTrigger,
} from '../../src/components/accordion'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": an accordion built the way an app builds its
// own, from the public layers only (docs/ui-sdk-migration/utilisation-layer.md):
// UI SDK's parts (`primitives/accordion`) and the look (`stylex/accordion`),
// imported through the package subpaths. The panel's height, the chevron's
// turn and the tints are CSS on UI SDK's attributes, so no motion module is
// needed. The pre-bound `Accordion` sits beside it;
// tests/storybook/accordion.spec.ts checks that both behave alike (headings,
// buttons, regions, expanded state, the keys).

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: size.gap,
		width: 360,
	},
	text: { margin: 0 },
})

const items = [
	{ value: 'shipping', label: 'Shipping' },
	{ value: 'returns', label: 'Returns' },
	{ value: 'warranty', label: 'Warranty' },
] as const

function ComposedAccordion(props: { name: string }) {
	const a = accordionStyle()
	return (
		<Accordion {...a.root()} defaultValue={['shipping']}>
			<For each={items}>
				{(item) => (
					<AccordionItem {...a.item()} value={item.value}>
						<AccordionHeader {...a.header()}>
							<AccordionTrigger {...a.trigger()}>
								<span {...a.label()}>
									<span aria-hidden="true" {...a.labelReserve()}>
										{item.label}
									</span>
									<span {...a.labelText()}>{item.label}</span>
								</span>
								<span aria-hidden="true" {...a.chevron()}>
									<IconChevronRight {...a.glyph()} />
								</span>
							</AccordionTrigger>
						</AccordionHeader>
						<AccordionPanel {...a.panel()}>
							<div {...a.body()}>
								<p {...toSolid(stylex.props(s.text))}>
									{props.name}: {item.label} terms
								</p>
							</div>
						</AccordionPanel>
					</AccordionItem>
				)}
			</For>
		</Accordion>
	)
}

function PreBoundAccordion(props: { name: string }) {
	return (
		<GlazeAccordion defaultValue={['shipping']}>
			<For each={items}>
				{(item) => (
					<GlazeAccordionItem value={item.value}>
						<GlazeAccordionHeader>
							<GlazeAccordionTrigger label={item.label} />
						</GlazeAccordionHeader>
						<GlazeAccordionPanel>
							<p {...toSolid(stylex.props(s.text))}>
								{props.name}: {item.label} terms
							</p>
						</GlazeAccordionPanel>
					</GlazeAccordionItem>
				)}
			</For>
		</GlazeAccordion>
	)
}

export function AccordionComposed() {
	return (
		<div {...toSolid(stylex.props(s.column))}>
			<div data-key="composed">
				<ComposedAccordion name="Composed" />
			</div>
			<div data-key="pre-bound">
				<PreBoundAccordion name="Pre-bound" />
			</div>
		</div>
	)
}
