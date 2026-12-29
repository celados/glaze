import { IconSearch, type IconProps } from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { isGlyphKey, kbd, kbdGlyph, kbdGroup } from '@celados/glaze/stylex/kbd'
import { dynamic, type JSX } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandGroupLabel,
	CommandInput,
	CommandItem,
	CommandList,
} from '@ui-sdk/solid/command'
import { Dialog, DialogBackdrop, DialogContent } from '@ui-sdk/solid/dialog'
import { useShortcut } from '@ui-sdk/solid/shortcuts'
import { createMemo, createSignal, For, isStatic, Show } from 'solid-js'

import { attachSearchCursor } from '../../shared/search-cursor.motion'
import { commandPaletteStyles as s } from './styles'

// beUI's command palette (components/motion/command-palette.tsx) on UI SDK:
// a Dialog holds a Command. UI SDK owns the dialog (modal, Escape, outside
// press, focus in and back), the field's combobox over its listbox, fuzzy
// filtering with keywords, the highlight and Enter/click to run. The block
// keeps beUI's look: the blurred page, the raised panel with its search row
// and Esc cap, grouped rows with a badge and hint cap, and the sliding
// highlight (shared/search-cursor.motion). A hint (`⌘ ⇧ N`) is drawn as
// Glaze's key caps, one per space-separated key. Enter and exit are CSS on UI SDK's
// `data-starting-style` / `data-ending-style`.

export type CommandItem = {
	id: string
	label: string
	group?: string
	hint?: string
	keywords?: string[]
	icon?: (props: IconProps) => JSX.Element
	badge?: () => JSX.Element
	onSelect: () => void
}

export type CommandPaletteProps = {
	items: CommandItem[]
	/** The shortcut that toggles the palette, in UI SDK's syntax. Default `mod+k`. */
	shortcut?: string
	placeholder?: string
	emptyMessage?: string
	open?: boolean
	onOpenChange?: (open: boolean) => void
}

export function CommandPalette(props: CommandPaletteProps) {
	const [internal, setInternal] = createSignal(false),
		open = () => props.open ?? internal(),
		hasIcons = createMemo(() => props.items.some((item) => item.icon)),
		groups = createMemo(() => {
			const map = new Map<string, CommandItem[]>()
			for (const item of props.items) {
				const group = item.group ?? 'Results'
				map.set(group, [...(map.get(group) ?? []), item])
			}
			return [...map.entries()]
		}),
		highlight = motion((list: HTMLElement) =>
			attachSearchCursor(list, { command: true }),
		)
	let content: HTMLElement | undefined
	const commit = (next: boolean) => {
		if (props.open === undefined) setInternal(next)
		props.onOpenChange?.(next)
	}
	const keys = () => props.shortcut ?? 'mod+k'
	// Opens from the page; a modal dialog pauses page shortcuts, so the same
	// keys close it from inside.
	useShortcut(keys, () => commit(true))
	useShortcut(keys, () => commit(false), {
		layer: () => content,
		allowInInput: true,
	})
	const run = (value: string) => {
		const item = props.items.find((entry) => entry.id === value)
		if (!item) return
		item.onSelect()
		commit(false)
	}
	return (
		<Dialog open={open()} onOpenChange={(next) => commit(next)}>
			<DialogBackdrop {...stylex.props(s.backdrop)} />
			<DialogContent
				ref={(element) => (content = element)}
				aria-label="Command palette"
				{...stylex.props(s.panel)}
			>
				<Command onAction={run}>
					<div {...stylex.props(s.header)}>
						<IconSearch aria-hidden="true" {...stylex.props(s.search)} />
						<CommandInput
							aria-label="Search commands"
							placeholder={props.placeholder ?? 'Type a command or search…'}
							{...stylex.props(s.input)}
						/>
						<kbd aria-hidden="true" {...kbd(s.escape)}>
							Esc
						</kbd>
					</div>
					<CommandEmpty {...stylex.props(s.empty)}>
						{props.emptyMessage ?? 'No results found.'}
					</CommandEmpty>
					<CommandList aria-label="Commands" {...stylex.props(s.list)}>
						<ScrollArea styles={s.scroll}>
							<ScrollAreaViewport tabindex={-1} styles={s.viewport}>
								<ScrollAreaContent ref={highlight} styles={s.rows}>
									<span
										data-search-highlight
										aria-hidden="true"
										{...stylex.props(s.highlight)}
									/>
									<For each={groups()}>
										{(group) => (
											<CommandGroup>
												<CommandGroupLabel {...stylex.props(s.groupLabel)}>
													{group[0]}
												</CommandGroupLabel>
												<For each={group[1]}>
													{(item) => {
														// Plain item records keep their icon; a store-backed one may swap it.
														const Icon = dynamic(() => item.icon, {
															static: isStatic(item, 'icon'),
														})
														return (
															<CommandItem
																value={item.id}
																label={item.label}
																keywords={[
																	item.group ?? '',
																	...(item.keywords ?? []),
																]}
																{...stylex.props(s.option)}
															>
																<Show
																	when={item.icon}
																	fallback={
																		<Show when={hasIcons()}>
																			<span {...stylex.props(s.icon)} />
																		</Show>
																	}
																>
																	<Icon
																		aria-hidden="true"
																		{...stylex.props(s.icon)}
																	/>
																</Show>
																<span {...stylex.props(s.label)}>
																	{item.label}
																</span>
																<Show when={item.badge}>
																	{(badge) => (
																		<span {...stylex.props(s.badge)}>
																			{badge()()}
																		</span>
																	)}
																</Show>
																<Show when={item.hint}>
																	{(hint) => (
																		<kbd
																			aria-hidden="true"
																			{...kbdGroup(s.hint)}
																		>
																			<For each={hint().split(' ')}>
																				{(key) => (
																					<kbd
																						{...(isGlyphKey(key)
																							? kbdGlyph()
																							: kbd())}
																					>
																						{key}
																					</kbd>
																				)}
																			</For>
																		</kbd>
																	)}
																</Show>
															</CommandItem>
														)
													}}
												</For>
											</CommandGroup>
										)}
									</For>
								</ScrollAreaContent>
							</ScrollAreaViewport>
							<ScrollAreaScrollbar />
						</ScrollArea>
					</CommandList>
				</Command>
			</DialogContent>
		</Dialog>
	)
}
