import type { Element } from 'solid-js'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import {
	Accordion,
	AccordionHeader,
	AccordionItem,
	AccordionPanel,
	AccordionTrigger,
} from '@ui-sdk/solid/accordion'
import { createSignal, For, Show, untrack } from 'solid-js'

import { attachBouncyAccordion } from './motion'
import { bouncyAccordionStyles as s } from './styles'

// UI SDK's single-open Accordion with the panels kept mounted; ./motion.ts
// springs the rows apart around the open one, sizes its panel and rounds the
// corners that meet the gap.

export type BouncyAccordionItem = {
	id: string
	title: Element
	description?: Element
	icon?: Element
	disabled?: boolean
}
export type BouncyAccordionClassNames = {
	root?: string
	item?: string
	trigger?: string
	icon?: string
	title?: string
	chevron?: string
	content?: string
	description?: string
}
export interface BouncyAccordionProps {
	items: BouncyAccordionItem[]
	/** The open row's id, or null for none. Pass it to control the accordion. */
	value?: string | null
	/** The row open at first, when uncontrolled. */
	defaultValue?: string | null
	onValueChange?: (value: string | null) => void
	/** Whether the open row can close, leaving none open. Default true. */
	collapsible?: boolean
	class?: string
	classNames?: BouncyAccordionClassNames
}
const classes = (base: string | undefined, ...extra: (string | undefined)[]) =>
	[base, ...extra].filter(Boolean).join(' ')
export function BouncyAccordion(props: BouncyAccordionProps) {
	const [internal, setInternal] = createSignal(
		untrack(() => props.defaultValue ?? null),
	)
	// A controlled null means no open row; it must not fall back to internal state.
	const active = () => (props.value === undefined ? internal() : props.value)
	return (
		<Accordion
			value={active() === null ? [] : [active()!]}
			onValueChange={(value) => {
				const next = value[0] ?? null
				if (props.value === undefined) setInternal(next)
				props.onValueChange?.(next)
			}}
			collapsible={props.collapsible ?? true}
			keepMounted
			class={classes(
				stylex.props(s.accordion).className,
				props.class,
				props.classNames?.root,
			)}
			ref={motion(attachBouncyAccordion)}
		>
			<For each={props.items} keyed={(item) => item.id}>
				{(item) => (
					<AccordionItem
						value={item().id}
						disabled={item().disabled}
						data-bouncy-row
						data-has-description={item().description ? 'true' : 'false'}
						class={classes(
							stylex.props(s.accordionItem, item().disabled && s.disabled)
								.className,
							props.classNames?.item,
						)}
					>
						<AccordionHeader class={stylex.props(s.accordionHeader).className}>
							<AccordionTrigger
								class={classes(
									stylex.props(s.accordionTrigger).className,
									props.classNames?.trigger,
								)}
							>
								<Show when={item().icon}>
									<span
										class={classes(
											stylex.props(s.accordionIcon).className,
											props.classNames?.icon,
										)}
									>
										{item().icon}
									</span>
								</Show>
								<span
									class={classes(
										stylex.props(s.accordionTitle).className,
										props.classNames?.title,
									)}
								>
									{item().title}
								</span>
								<span
									data-bouncy-chevron
									aria-hidden="true"
									class={classes(
										stylex.props(s.chevron).className,
										props.classNames?.chevron,
									)}
								>
									<svg
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										stroke-width="2"
										stroke-linecap="round"
										stroke-linejoin="round"
										{...stylex.attrs(s.icon)}
									>
										<path d="m6 9 6 6 6-6" />
									</svg>
								</span>
							</AccordionTrigger>
						</AccordionHeader>
						<AccordionPanel
							data-bouncy-content
							class={classes(
								stylex.props(s.accordionContent).className,
								props.classNames?.content,
							)}
						>
							<div data-bouncy-inner {...stylex.attrs(s.accordionInner)}>
								<div
									class={classes(
										stylex.props(s.accordionDescription).className,
										props.classNames?.description,
									)}
								>
									{item().description}
								</div>
							</div>
						</AccordionPanel>
					</AccordionItem>
				)}
			</For>
		</Accordion>
	)
}
