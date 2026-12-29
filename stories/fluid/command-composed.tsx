import {
	Command as GlazeCommand,
	CommandEmpty as GlazeCommandEmpty,
	CommandInput as GlazeCommandInput,
	CommandList as GlazeCommandList,
} from '@celados/glaze/command'
import { motion } from '@celados/glaze/motion'
import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { commandStyle, commandStyleList } from '@celados/glaze/stylex/command'
import {
	Command,
	CommandEmpty,
	CommandInput,
	CommandItem,
	CommandItemText,
	CommandList,
} from '@ui-sdk/solid/command'
import { For } from 'solid-js'

import { DemoColumn } from '../previews/demo-column'

// "Composed from the layers": a Command from `primitives/command` and
// `stylex/command`, with Glaze's ScrollArea for the rows, beside the pre-bound one
// (tests/storybook/command.spec.ts).

const actions = [
	{ value: 'copy', label: 'Copy link' },
	{ value: 'duplicate', label: 'Duplicate' },
	{ value: 'archive', label: 'Archive' },
]

function ComposedActions() {
	const look = commandStyle()
	const scroll = commandStyleList()
	return (
		<Command {...look.root()}>
			<div {...look.field()}>
				<CommandInput aria-label="Composed actions" {...look.input()} />
			</div>
			<CommandEmpty {...look.empty()}>No actions.</CommandEmpty>
			<CommandList {...look.list()}>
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
							<For each={actions}>
								{(action) => (
									<CommandItem
										value={action.value}
										label={action.label}
										{...look.item()}
									>
										<CommandItemText {...look.itemText()} />
									</CommandItem>
								)}
							</For>
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar />
				</ScrollArea>
			</CommandList>
		</Command>
	)
}

export function CommandComposedLayers() {
	return (
		<DemoColumn width={420}>
			<ComposedActions />
			<GlazeCommand items={actions}>
				<GlazeCommandInput aria-label="Pre-bound actions" />
				<GlazeCommandEmpty>No actions.</GlazeCommandEmpty>
				<GlazeCommandList />
			</GlazeCommand>
		</DemoColumn>
	)
}
