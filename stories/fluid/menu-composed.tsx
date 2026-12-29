import { motion } from '@celados/glaze/motion'
import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'
import { button } from '@celados/glaze/stylex/button'
import { toSolid } from '@celados/glaze/stylex/compose'
import { menuStyle, menuStyleList } from '@celados/glaze/stylex/menu'
import { scrollAreaStyle } from '@celados/glaze/stylex/scroll-area'
import * as stylex from '@stylexjs/stylex'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@ui-sdk/solid/menu'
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
import { size } from '../../src/styles/tokens.stylex'
import { Readout } from './input-story'

// "Composed from the layers": a menu from the public layers only, UI SDK's
// parts (`primitives/menu`, `primitives/scroll-area`) and the look
// (`stylex/menu` composed with `stylex/scroll-area`), beside the pre-bound
// one. tests/storybook/menu.spec.ts checks that both behave alike.

const s = stylex.create({
	row: { display: 'flex', alignItems: 'center', gap: size.gap, padding: 16 },
})

function ComposedMenu(props: { onAction: (value: string) => void }) {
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
			<MenuTrigger
				render={(trigger) => (
					<button {...trigger} {...button({ variant: 'secondary' })}>
						Composed
					</button>
				)}
			/>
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
							{row('rename', 'Rename')}
							{row('archive', 'Archive')}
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

export function MenuComposed() {
	const [picked, setPicked] = createSignal('none')
	return (
		<div {...toSolid(stylex.props(s.row))}>
			<ComposedMenu onAction={setPicked} />
			<GlazeMenu onAction={(value) => setPicked(`pre-bound ${value}`)}>
				<GlazeMenuTrigger
					render={(trigger) => (
						<button {...trigger} {...button({ variant: 'secondary' })}>
							Pre-bound
						</button>
					)}
				/>
				<GlazeMenuContent>
					<GlazeMenuItem value="rename" label="Rename" />
					<GlazeMenuItem value="archive" label="Archive" />
				</GlazeMenuContent>
			</GlazeMenu>
			<Readout name="picked" label="Picked">
				{picked()}
			</Readout>
		</div>
	)
}
