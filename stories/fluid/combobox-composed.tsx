import {
	Combobox as GlazeCombobox,
	ComboboxContent as GlazeComboboxContent,
	ComboboxInput as GlazeComboboxInput,
} from '@celados/glaze/combobox'
import { motion } from '@celados/glaze/motion'
import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'
import { ControlFrame } from '@celados/glaze/primitives/control-frame'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import {
	comboboxStyle,
	comboboxStyleList,
} from '@celados/glaze/stylex/combobox'
import {
	Combobox,
	ComboboxContent,
	ComboboxEmpty,
	ComboboxInput,
	ComboboxItem,
	ComboboxItemIndicator,
	ComboboxItemText,
	ComboboxList,
	ComboboxTrigger,
} from '@ui-sdk/solid/combobox'
import { createSignal, For } from 'solid-js'

import { DemoColumn } from '../previews/demo-column'

// "Composed from the layers": a Combobox built the way an app builds its own,
// from the public layers only: UI SDK's parts (`primitives/combobox`), the
// control frame (`primitives/control-frame`), the look (`stylex/combobox`)
// and Glaze's ScrollArea, through the package subpaths. The pre-bound one sits
// beside it; tests/storybook/combobox.spec.ts checks both behave alike.

const plans = [
	{ value: 'free', label: 'Free' },
	{ value: 'pro', label: 'Pro' },
	{ value: 'team', label: 'Team' },
]

function ComposedPlan() {
	const look = comboboxStyle()
	const list = comboboxStyleList()
	const [anchor, setAnchor] = createSignal<HTMLElement>()
	return (
		<Combobox items={plans} defaultValue="pro">
			<div {...look.field()}>
				<ControlFrame ref={setAnchor} {...look.frame()}>
					<ComboboxInput
						aria-label="Composed plan"
						data-frame-control=""
						{...look.input()}
					/>
					<ComboboxTrigger aria-label="Show options" {...look.trigger()}>
						<svg
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"
							{...look.chevron()}
						>
							<path d="M6 9l6 6 6-6" />
						</svg>
					</ComboboxTrigger>
				</ControlFrame>
			</div>
			<ComboboxContent {...look.content()} anchor={anchor()} sideOffset={6}>
				<ScrollArea styles={list.scrollArea}>
					<ScrollAreaViewport styles={list.scrollViewport}>
						<ScrollAreaContent
							styles={list.scrollContent}
							ref={motion((element: HTMLElement) =>
								attachFluidHover(element, {
									rows: '[role="option"]',
									follow: 'data-highlighted',
									highlight: look.highlight(),
								}),
							)}
						>
							<ComboboxEmpty {...look.empty()}>No results.</ComboboxEmpty>
							<ComboboxList {...look.list()}>
								<For each={plans}>
									{(plan) => (
										<ComboboxItem
											{...look.item()}
											value={plan.value}
											label={plan.label}
										>
											<ComboboxItemText {...look.itemText()} />
											<ComboboxItemIndicator
												keepMounted
												{...look.itemIndicator()}
											>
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
											</ComboboxItemIndicator>
										</ComboboxItem>
									)}
								</For>
							</ComboboxList>
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar />
				</ScrollArea>
			</ComboboxContent>
		</Combobox>
	)
}

export function ComboboxComposedLayers() {
	return (
		<DemoColumn width={360}>
			<ComposedPlan />
			<GlazeCombobox items={plans} defaultValue="pro">
				<GlazeComboboxInput aria-label="Pre-bound plan" />
				<GlazeComboboxContent />
			</GlazeCombobox>
		</DemoColumn>
	)
}
