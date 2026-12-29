import { motion } from '@celados/glaze/motion'
import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'
import { toSolid } from '@celados/glaze/stylex/compose'
import { input } from '@celados/glaze/stylex/input'
import { scrollAreaStyle } from '@celados/glaze/stylex/scroll-area'
import {
	triggerMenuStyle,
	triggerMenuStyleList,
} from '@celados/glaze/stylex/trigger-menu'
import * as stylex from '@stylexjs/stylex'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaThumb,
	ScrollAreaViewport,
} from '@ui-sdk/solid/scroll-area'
import {
	TriggerMenu,
	TriggerMenuContent,
	TriggerMenuInput,
	TriggerMenuItem,
	TriggerMenuList,
	TriggerMenuStatus,
	type TriggerMenuDataItem,
} from '@ui-sdk/solid/trigger-menu'
import { For } from 'solid-js'

import {
	TriggerMenu as GlazeTriggerMenu,
	TriggerMenuContent as GlazeTriggerMenuContent,
	TriggerMenuInput as GlazeTriggerMenuInput,
	TriggerMenuStatus as GlazeTriggerMenuStatus,
} from '../../src/components/trigger-menu'
import { DemoColumn } from '../previews/demo-column'
import { people } from './trigger-menu-cases'

// "Composed from the layers": a trigger menu from the public layers only, UI
// SDK's parts (`primitives/trigger-menu`, `primitives/scroll-area`) and the look
// (`stylex/trigger-menu` composed with `stylex/scroll-area`, the field in
// `stylex/input`), beside the pre-bound one. tests/storybook/trigger-menu.spec.ts
// checks that both behave alike.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 16 },
})

function ComposedTriggerMenu() {
	const t = triggerMenuStyle()
	const list = triggerMenuStyleList()
	const sa = scrollAreaStyle()
	return (
		<TriggerMenu triggers={[{ char: '@', items: people }]}>
			<TriggerMenuInput
				aria-label="Composed message"
				{...input({ multiline: true })}
			/>
			<TriggerMenuStatus {...t.status()} />
			<TriggerMenuContent sideOffset={6} {...t.content()}>
				<ScrollArea {...sa.root(list.scrollArea)}>
					<ScrollAreaViewport {...sa.viewport(list.scrollViewport)}>
						<ScrollAreaContent
							{...sa.content(list.scrollContent)}
							ref={motion((element: HTMLElement) =>
								attachFluidHover(element, {
									rows: '[data-slot="trigger-menu-item"]',
									follow: 'data-highlighted',
									highlight: t.highlight(),
								}),
							)}
						>
							<TriggerMenuList {...t.list()}>
								{(state) => (
									<For each={state.items as TriggerMenuDataItem[]}>
										{(item) => (
											<TriggerMenuItem
												value={item.value}
												label={item.label}
												{...t.item()}
											>
												<span {...t.itemText()}>
													<span {...t.itemLabel()}>{item.label}</span>
												</span>
											</TriggerMenuItem>
										)}
									</For>
								)}
							</TriggerMenuList>
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar {...sa.scrollbar()}>
						<ScrollAreaThumb {...sa.thumb()} />
					</ScrollAreaScrollbar>
				</ScrollArea>
			</TriggerMenuContent>
		</TriggerMenu>
	)
}

export function TriggerMenuComposed() {
	return (
		<DemoColumn width={360}>
			<div {...toSolid(stylex.props(s.column))}>
				<ComposedTriggerMenu />
				<GlazeTriggerMenu triggers={[{ char: '@', items: people }]}>
					<GlazeTriggerMenuInput
						aria-label="Pre-bound message"
						{...input({ multiline: true })}
					/>
					<GlazeTriggerMenuStatus />
					<GlazeTriggerMenuContent />
				</GlazeTriggerMenu>
			</div>
		</DemoColumn>
	)
}
