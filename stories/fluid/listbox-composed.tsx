import { Listbox as GlazeListbox } from '@celados/glaze/listbox'
import { motion } from '@celados/glaze/motion'
import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { listboxStyle, listboxStyleList } from '@celados/glaze/stylex/listbox'
import {
	Listbox,
	ListboxItem,
	ListboxItemIndicator,
} from '@ui-sdk/solid/listbox'
import { For } from 'solid-js'

import { DemoColumn } from '../previews/demo-column'

// "Composed from the layers": a Listbox from `primitives/listbox` and
// `stylex/listbox`, with Glaze's ScrollArea for the rows, beside the pre-bound one
// (tests/storybook/listbox.spec.ts).

const plans = [
	{ value: 'free', label: 'Free' },
	{ value: 'pro', label: 'Pro' },
	{ value: 'team', label: 'Team' },
]

function ComposedPlan() {
	const look = listboxStyle()
	const scroll = listboxStyleList()
	return (
		<Listbox aria-label="Composed plan" defaultValue="pro" {...look.root()}>
			<ScrollArea styles={scroll.scrollArea}>
				<ScrollAreaViewport styles={scroll.scrollViewport}>
					<ScrollAreaContent
						styles={scroll.scrollContent}
						ref={motion((element) =>
							attachFluidHover(element, {
								rows: '[role="option"]',
								follow: 'data-highlighted',
								highlight: look.highlight(),
							}),
						)}
					>
						<For each={plans}>
							{(plan) => (
								<ListboxItem value={plan.value} {...look.item()}>
									<span {...look.itemText()}>{plan.label}</span>
									<ListboxItemIndicator keepMounted {...look.itemIndicator()}>
										<svg
											viewBox="0 0 24 24"
											fill="none"
											stroke="currentColor"
											stroke-width="2"
											stroke-linecap="round"
											stroke-linejoin="round"
											aria-hidden="true"
											{...look.check()}
										>
											<path
												d="M4 12L9 17L20 6"
												pathLength="1"
												{...look.checkPath()}
											/>
										</svg>
									</ListboxItemIndicator>
								</ListboxItem>
							)}
						</For>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
		</Listbox>
	)
}

export function ListboxComposedLayers() {
	return (
		<DemoColumn>
			<ComposedPlan />
			<GlazeListbox
				aria-label="Pre-bound plan"
				items={plans}
				defaultValue="pro"
			/>
		</DemoColumn>
	)
}
