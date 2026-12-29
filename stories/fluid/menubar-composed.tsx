import { motion } from '@celados/glaze/motion'
import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'
import { toSolid } from '@celados/glaze/stylex/compose'
import { menuStyle, menuStyleList } from '@celados/glaze/stylex/menu'
import { menubarStyle } from '@celados/glaze/stylex/menubar'
import { scrollAreaStyle } from '@celados/glaze/stylex/scroll-area'
import * as stylex from '@stylexjs/stylex'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@ui-sdk/solid/menu'
import { Menubar } from '@ui-sdk/solid/menubar'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaThumb,
	ScrollAreaViewport,
} from '@ui-sdk/solid/scroll-area'
import { createSignal } from 'solid-js'

import {
	Menu as GlazeMenu,
	MenuContent as GlazeMenuContent,
	MenuItem as GlazeMenuItem,
	MenuTrigger as GlazeMenuTrigger,
} from '../../src/components/menu'
import { Menubar as GlazeMenubar } from '../../src/components/menubar'
import { Readout } from './input-story'

// "Composed from the layers": a menubar from the public layers only, UI SDK's
// parts (`primitives/menubar`, `primitives/menu`, `primitives/scroll-area`)
// and the look (`stylex/menubar`, `stylex/menu`, `stylex/scroll-area`), beside
// the pre-bound one. tests/storybook/menubar.spec.ts checks that both behave
// alike.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 16, padding: 16 },
})

function ComposedMenu(props: {
	label: string
	onAction: (value: string) => void
}) {
	const m = menuStyle()
	const list = menuStyleList()
	const sa = scrollAreaStyle()
	const row = (value: string, label: string) => (
		<MenuItem value={value} label={label} {...m.item()}>
			<span {...m.itemText()}>
				<span {...m.itemLabel()}>{label}</span>
			</span>
		</MenuItem>
	)
	return (
		<Menu onAction={(value) => props.onAction(`composed ${value}`)}>
			<MenuTrigger {...menubarStyle().trigger()}>{props.label}</MenuTrigger>
			<MenuContent sideOffset={6} {...m.content()}>
				<ScrollArea {...sa.root(list.scrollArea)}>
					<ScrollAreaViewport {...sa.viewport(list.scrollViewport)}>
						<ScrollAreaContent
							{...sa.content(list.scrollContent)}
							ref={motion((element: HTMLElement) =>
								attachFluidHover(element, {
									rows: '[role^="menuitem"]',
									follow: 'data-highlighted',
									highlight: m.highlight(),
								}),
							)}
						>
							{row('new', 'New')}
							{row('open', 'Open')}
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar {...sa.scrollbar()}>
						<ScrollAreaThumb {...sa.thumb()} />
					</ScrollAreaScrollbar>
				</ScrollArea>
			</MenuContent>
		</Menu>
	)
}

export function MenubarComposed() {
	const [picked, setPicked] = createSignal('none')
	return (
		<div {...toSolid(stylex.props(s.column))}>
			<Menubar aria-label="Composed" {...menubarStyle().root()}>
				<ComposedMenu label="File" onAction={setPicked} />
				<ComposedMenu label="Edit" onAction={setPicked} />
			</Menubar>
			<GlazeMenubar aria-label="Pre-bound">
				<GlazeMenu onAction={(value) => setPicked(`pre-bound ${value}`)}>
					<GlazeMenuTrigger>File</GlazeMenuTrigger>
					<GlazeMenuContent>
						<GlazeMenuItem value="new" label="New" />
						<GlazeMenuItem value="open" label="Open" />
					</GlazeMenuContent>
				</GlazeMenu>
				<GlazeMenu onAction={(value) => setPicked(`pre-bound ${value}`)}>
					<GlazeMenuTrigger>Edit</GlazeMenuTrigger>
					<GlazeMenuContent>
						<GlazeMenuItem value="new" label="New" />
						<GlazeMenuItem value="open" label="Open" />
					</GlazeMenuContent>
				</GlazeMenu>
			</GlazeMenubar>
			<Readout name="picked" label="Picked">
				{picked()}
			</Readout>
		</div>
	)
}
