import type { JSX } from '@solidjs/web'

import { createSignal, For, Show } from 'solid-js'

import {
	Accordion,
	AccordionHeader,
	AccordionItem,
	AccordionPanel,
	AccordionTrigger,
} from '../../src/components/accordion'
import {
	accordionDocsDefault,
	accordionDocsFrame,
	accordionDocsItems,
	accordionMultiDefault,
	accordionMultiItems,
	accordionRowItems,
	accordionSectionFrame,
	accordionSingleItems,
	accordionStandalone,
	type AccordionExpand,
} from '../../verification/fluid/docs-data/accordion'
import { DemoColumn } from '../previews/demo-column'
import { Readout } from './input-story'

// The FF Accordion docs page (app/docs/accordion/page.tsx): the Playground
// (lib/docs/playgrounds/accordion.tsx) and the four example sections. The
// reference cases render the same markup (the removed FF reference app's docs/accordion.tsx);
// copy and widths are shared in docs-data/accordion.ts.

/**
 * The preview box of FF's `ComponentPreview` (`align="top"`, px-8 py-12,
 * min-h-[120px]) at the fixed width both sides share.
 */
function Preview(props: { children: JSX.Element }) {
	return (
		<div
			style={`display: flex; align-items: flex-start; justify-content: center; box-sizing: border-box; width: ${accordionSectionFrame.width}px; min-height: 120px; padding: 48px 32px`}
			data-docs-frame
		>
			{props.children}
		</div>
	)
}

/**
 * "Playground": `expand` is how many items open at once (one / one or none /
 * any number), `highlightExpanded` whether an open item holds its tint
 * (`highlight="item"`, else `"trigger"`).
 */
export function AccordionPlaygroundExample(props: {
	expand: AccordionExpand
	highlightExpanded: boolean
}) {
	// Single and multiple take different `defaultValue` shapes and an
	// uncontrolled group keeps the first: remount when the mode flips.
	return (
		<div
			style={`display: flex; justify-content: center; box-sizing: border-box; width: ${accordionDocsFrame.width}px; padding: 40px 24px`}
			data-docs-frame
		>
			<Show when={props.expand} keyed>
				{(expand) => (
					<DemoColumn>
						<Accordion
							{...(expand === 'any'
								? {
										multiple: true as const,
										defaultValue: [accordionDocsDefault],
									}
								: {
										collapsible: expand === 'oneOrNone',
										defaultValue: [accordionDocsDefault],
									})}
							highlight={props.highlightExpanded ? 'item' : 'trigger'}
						>
							<For each={accordionDocsItems}>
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
					</DemoColumn>
				)}
			</Show>
		</div>
	)
}

/** "Standalone": a single collapsible item with its own hover state. */
export function AccordionStandaloneExample() {
	return (
		<Preview>
			<div style="min-height: 120px; display: flex; align-items: center">
				<DemoColumn>
					<Accordion collapsible defaultValue={['item-1']}>
						<AccordionItem value={accordionStandalone.value}>
							<AccordionHeader>
								<AccordionTrigger label={accordionStandalone.title} />
							</AccordionHeader>
							<AccordionPanel>{accordionStandalone.content}</AccordionPanel>
						</AccordionItem>
					</Accordion>
				</DemoColumn>
			</div>
		</Preview>
	)
}

/** "Single Expand": one item open at a time. */
export function AccordionSingleExpandExample() {
	return (
		<Preview>
			<DemoColumn>
				<Accordion collapsible defaultValue={['item-1']}>
					<For each={accordionSingleItems}>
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
			</DemoColumn>
		</Preview>
	)
}

/** "Multi Expand": several items open at once. */
export function AccordionMultiExpandExample() {
	return (
		<Preview>
			<DemoColumn>
				<Accordion multiple defaultValue={[...accordionMultiDefault]}>
					<For each={accordionMultiItems}>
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
			</DemoColumn>
		</Preview>
	)
}

/** "Row highlight": `highlight="trigger"`, an open item holds no tint. */
export function AccordionRowHighlightExample() {
	return (
		<Preview>
			<DemoColumn>
				<Accordion collapsible defaultValue={['item-1']} highlight="trigger">
					<For each={accordionRowItems}>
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
			</DemoColumn>
		</Preview>
	)
}

/**
 * UI SDK's accordion props pass through: a controlled `value` array with
 * `multiple`, and `onValueChange(value, details)`.
 */
export function AccordionControlledExample() {
	const [value, setValue] = createSignal<string[]>([])
	return (
		<Preview>
			<DemoColumn>
				<Accordion multiple value={value()} onValueChange={setValue}>
					<For each={accordionMultiItems}>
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
				<Readout name="accordion">{value().join(',')}</Readout>
			</DemoColumn>
		</Preview>
	)
}
