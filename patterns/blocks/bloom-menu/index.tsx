import {
	IconBell,
	IconFileText,
	IconFolderClosed,
	IconLayoutGrid,
	IconLink,
	IconPlus,
	IconTable,
	IconX,
} from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import { dynamic, type JSX } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@ui-sdk/solid/menu'
import { createSignal, For, isStatic } from 'solid-js'

import { attachButtonMotion } from '../../shared/button.motion'
import { attachBloomPanel, attachBloomShell, type BloomShell } from './motion'
import { bloomMenuStyles as s } from './styles'

// A "Create" pill that blooms into a grid of actions in place. Behavior is UI
// SDK's Menu (roles, arrow keys, typeahead, Escape and outside presses, focus
// return); its content sits in the top layer over the pill's shell, which
// springs open in the page (./motion.ts).

export type BloomMenuItem = {
	label: string
	icon: (props: { class?: string }) => JSX.Element
}
const items: BloomMenuItem[] = [
	{ label: 'Doc', icon: IconFileText },
	{ label: 'Board', icon: IconLayoutGrid },
	{ label: 'Table', icon: IconTable },
	{ label: 'Folder', icon: IconFolderClosed },
	{ label: 'Reminder', icon: IconBell },
	{ label: 'Link', icon: IconLink },
]
export interface BloomMenuProps {
	/** The actions, three to a row. Defaults to six create actions. */
	items?: BloomMenuItem[]
	/** Runs with the chosen item's label; the menu then closes. */
	onSelect?: (label: string) => void
	class?: string
	styles?: stylex.StyleXStyles
}
export function BloomMenu(props: BloomMenuProps) {
	const [open, setOpen] = createSignal(false)
	let shell: BloomShell | undefined, shellElement: HTMLElement | undefined
	// Every close starts the shell's spring in the same task, so it runs beside
	// UI SDK's exit fade of the content.
	const change = (next: boolean) => {
		setOpen(next)
		if (!next) shell?.close()
	}
	const root = motion((element: HTMLElement) =>
			attachBloomShell(element, (next) => {
				shell = next
			}),
		),
		panel = motion((element: HTMLElement) =>
			attachBloomPanel(element, () => shell),
		),
		press = motion((element) =>
			attachButtonMotion(element, {
				pressScale: () => 0.97,
				hoverScale: () => 1,
				ripple: () => false,
			}),
		)
	// The content's top edge rides the shell's (inside its 1px border), centered
	// on it, as the shell grows from its middle.
	const anchor = {
		getBoundingClientRect: () => {
			const box = shellElement?.getBoundingClientRect()
			return box
				? { x: box.left + box.width / 2, y: box.top + 1, width: 0, height: 0 }
				: { x: 0, y: 0, width: 0, height: 0 }
		},
	}
	const rootStyle = () => stylex.attrs(s.root, props.styles)
	return (
		<Menu open={open()} onOpenChange={(next) => change(next)} loop>
			<div
				ref={root}
				data-bloom-menu
				data-open={open() ? 'true' : 'false'}
				{...rootStyle()}
				class={[rootStyle().class, props.class]}
			>
				<div aria-hidden="true" {...stylex.attrs(s.spacer)} />
				<div {...stylex.attrs(s.center)}>
					<div
						ref={(element) => {
							shellElement = element
						}}
						data-bloom-shell
						{...stylex.attrs(s.shell)}
					>
						<MenuTrigger
							ref={press}
							data-bloom-trigger
							{...stylex.attrs(s.trigger)}
						>
							<span {...stylex.attrs(s.label)}>
								Create
								<IconPlus {...stylex.attrs(s.icon)} />
							</span>
						</MenuTrigger>
					</div>
				</div>
				<MenuContent
					ref={panel}
					anchor={anchor}
					side="bottom"
					align="center"
					sideOffset={0}
					collisionPadding={0}
					data-bloom-panel
					aria-label="Create"
					{...stylex.attrs(s.panel)}
				>
					<div {...stylex.attrs(s.header)}>
						<span {...stylex.attrs(s.title)}>Create</span>
						<button
							type="button"
							onClick={() => change(false)}
							aria-label="Close menu"
							{...stylex.attrs(s.close)}
						>
							<IconX {...stylex.attrs(s.icon)} />
						</button>
					</div>
					<div data-bloom-grid {...stylex.attrs(s.grid)}>
						<For each={props.items ?? items}>
							{(item, index) => {
								// Plain item records keep their icon; a store-backed one may swap it.
								const Icon = dynamic(() => item.icon, {
									static: isStatic(item, 'icon'),
								})
								return (
									<MenuItem
										value={item.label}
										onSelect={() => props.onSelect?.(item.label)}
										{...stylex.attrs(
											s.item,
											index() % 3 !== 2 && s.rightBorder,
											index() < 3 && s.bottomBorder,
										)}
									>
										<span
											data-bloom-item-content
											{...stylex.attrs(s.itemContent)}
										>
											<Icon class={stylex.attrs(s.itemIcon).class} />
											<span {...stylex.attrs(s.itemLabel)}>{item.label}</span>
										</span>
									</MenuItem>
								)
							}}
						</For>
					</div>
				</MenuContent>
			</div>
		</Menu>
	)
}
