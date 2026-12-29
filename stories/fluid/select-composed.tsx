import {
	Field as GlazeField,
	FieldDescription as GlazeFieldDescription,
	FieldLabel as GlazeFieldLabel,
} from '@celados/glaze/field'
import { motion } from '@celados/glaze/motion'
import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'
import {
	ControlFrame,
	FieldFrameContext,
	FrameTick,
} from '@celados/glaze/primitives/control-frame'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import {
	Select as GlazeSelect,
	SelectContent as GlazeSelectContent,
	SelectTrigger as GlazeSelectTrigger,
} from '@celados/glaze/select'
import { controlFrameStyle } from '@celados/glaze/stylex/control-frame'
import { fieldStyle } from '@celados/glaze/stylex/field'
import { selectStyle, selectStyleList } from '@celados/glaze/stylex/select'
import { Field, FieldDescription, FieldLabel } from '@ui-sdk/solid/field'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectItemIndicator,
	SelectItemText,
	SelectTrigger,
	SelectValue,
} from '@ui-sdk/solid/select'
import { createUniqueId, For } from 'solid-js'

import { DemoColumn } from '../previews/demo-column'

// "Composed from the layers": a Select inside a Field built the way an app
// builds its own, from the public layers only
// (docs/ui-sdk-migration/utilisation-layer.md): UI SDK's parts
// (`primitives/field`, `primitives/select`), the control frame
// (`primitives/control-frame`), the looks (`stylex/field`, `stylex/select`,
// `stylex/control-frame`) and Glaze's ScrollArea, imported through the package
// subpaths. The pre-bound Field and Select sit beside it;
// tests/storybook/select.spec.ts checks that both behave alike (role, name,
// description, value, the keyboard, the list's name and the success tick).

const plans = [
	{ value: 'free', label: 'Free' },
	{ value: 'pro', label: 'Pro' },
	{ value: 'team', label: 'Team' },
]

function ComposedPlan() {
	const field = fieldStyle()
	const look = selectStyle({ framed: true })
	const list = selectStyleList()
	const frame = controlFrameStyle({ flush: true })
	const label = createUniqueId()
	// The field's success tick: what Glaze's Field tells the controls inside.
	const design = { success: () => true, reserveMessage: () => 0 }
	return (
		<FieldFrameContext value={design}>
			<Field
				name="composed-plan"
				{...field.field()}
				data-orientation="vertical"
				data-success=""
			>
				<FieldLabel id={label} {...field.label()}>
					Composed plan
				</FieldLabel>
				<Select items={plans} defaultValue="pro" placeholder="Select…">
					<div {...look.wrapper()}>
						<ControlFrame {...frame.frame()}>
							<SelectTrigger {...look.trigger()} data-frame-control="">
								<SelectValue {...look.value()} />
								<FrameTick {...frame.tick()} path={frame.tickPath()} />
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
							</SelectTrigger>
						</ControlFrame>
					</div>
					<SelectContent
						{...look.content()}
						sideOffset={6}
						aria-labelledby={label}
					>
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
									<For each={plans}>
										{(plan) => (
											<SelectItem
												{...look.item()}
												value={plan.value}
												label={plan.label}
											>
												<span {...look.itemText()}>
													<SelectItemText>{plan.label}</SelectItemText>
												</span>
												<SelectItemIndicator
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
												</SelectItemIndicator>
											</SelectItem>
										)}
									</For>
								</ScrollAreaContent>
							</ScrollAreaViewport>
							<ScrollAreaScrollbar />
						</ScrollArea>
					</SelectContent>
				</Select>
				<FieldDescription {...field.description()}>
					Billed monthly.
				</FieldDescription>
			</Field>
		</FieldFrameContext>
	)
}

export function SelectComposedLayers() {
	return (
		<DemoColumn width={360}>
			<ComposedPlan />
			<GlazeField name="pre-bound-plan" success>
				<GlazeFieldLabel>Pre-bound plan</GlazeFieldLabel>
				<GlazeSelect items={plans} defaultValue="pro">
					<GlazeSelectTrigger />
					<GlazeSelectContent />
				</GlazeSelect>
				<GlazeFieldDescription>Billed monthly.</GlazeFieldDescription>
			</GlazeField>
		</DemoColumn>
	)
}
