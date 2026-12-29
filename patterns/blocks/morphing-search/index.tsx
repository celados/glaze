import { IconSearch, type IconProps } from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { kbd } from '@celados/glaze/stylex/kbd'
import { dynamic, type JSX } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import {
	Command,
	CommandEmpty,
	CommandInput,
	CommandItem,
	CommandList,
} from '@ui-sdk/solid/command'
import { Dialog, DialogContent, DialogTrigger } from '@ui-sdk/solid/dialog'
import {
	createEffect,
	createSignal,
	For,
	isStatic,
	Show,
	untrack,
} from 'solid-js'

import { attachSearchCursor } from '../../shared/search-cursor.motion'
import {
	attachMorphingSearch,
	attachSearchList,
	type MorphingShell,
} from './motion'
import { morphingSearchStyles as s } from './styles'

// beUI's morphing search (components/motion/morphing-search.tsx) on UI SDK: a
// field in the page whose glass grows into a search panel. UI SDK's Dialog
// owns opening (the field is its trigger, with a bare-key shortcut), modality,
// Escape and outside press, and focus in and back; its Command owns the
// combobox over the results, `contains` filtering over titles, descriptions
// and keywords, the highlight and running. The morph is split across the
// layers UI SDK gives (motion.ts): the shell springs in the page, the content
// is revealed over it in the top layer.

export type MorphingSearchItem = {
	id: string
	title: string
	description?: string
	keywords?: string[]
	icon?: (props: IconProps) => JSX.Element
	onSelect?: () => void
}

export type MorphingSearchProps = {
	items: MorphingSearchItem[]
	placeholder?: string
	/**
	 * A key that opens the search while focus is not in a text field, in UI
	 * SDK's shortcut syntax. Default `f`; an empty string registers none.
	 */
	shortcut?: string
	/** A 48px search button instead of the field. */
	iconOnly?: boolean
	emptyMessage?: string
	open?: boolean
	defaultOpen?: boolean
	onOpenChange?: (open: boolean) => void
	onQueryChange?: (query: string) => void
	onSelect?: (item: MorphingSearchItem) => void
	class?: string
}

export function MorphingSearch(props: MorphingSearchProps) {
	const [internal, setInternal] = createSignal(
			untrack(() => props.defaultOpen ?? false),
		),
		[query, setQuery] = createSignal(''),
		open = () => props.open ?? internal(),
		placeholder = () => props.placeholder ?? 'Search',
		shortcut = () => props.shortcut ?? 'f'
	let shell: MorphingShell | undefined
	const changeQuery = (next: string) => {
		setQuery(next)
		props.onQueryChange?.(next)
	}
	// The shell measures the field before the content mounts, so an open from
	// the trigger places it at once; the effect follows an `open` prop. A
	// controlled search morphs only once its owner accepts the change.
	const morph = (next: boolean) => (next ? shell?.open() : shell?.close())
	const commit = (next: boolean) => {
		if (props.open === undefined) {
			morph(next)
			setInternal(next)
		}
		props.onOpenChange?.(next)
	}
	createEffect(open, (next) => {
		morph(next)
		if (next) changeQuery('')
	})
	const run = (value: string) => {
		const item = props.items.find((entry) => entry.id === value)
		if (!item) return
		item.onSelect?.()
		props.onSelect?.(item)
		commit(false)
	}
	const attach = motion((root: HTMLElement) =>
		attachMorphingSearch(root, (api) => {
			shell = api
			// A search that starts open grows from the field once it is measured.
			if (untrack(open)) api?.open()
		}),
	)
	const highlight = motion((list: HTMLElement) => attachSearchCursor(list))
	const fade = motion(attachSearchList)
	const attrs = () => stylex.attrs(s.anchor, props.iconOnly && s.iconAnchor)
	return (
		<div ref={attach} {...stylex.attrs(s.root)}>
			<Dialog open={open()} onOpenChange={(next) => commit(next)}>
				<div
					data-search-anchor
					{...attrs()}
					class={[attrs().class, props.class]}
				>
					<div
						data-search-shell
						aria-hidden="true"
						{...stylex.attrs(s.shell)}
					/>
					<DialogTrigger
						data-search-trigger
						aria-label={placeholder()}
						shortcut={shortcut() || undefined}
						{...stylex.attrs(s.trigger, props.iconOnly && s.iconTrigger)}
					/>
					<div
						aria-hidden="true"
						data-open={open() ? '' : undefined}
						{...stylex.attrs(s.label, props.iconOnly && s.iconLabel)}
					>
						<IconSearch {...stylex.attrs(s.glyph)} />
						<Show when={!props.iconOnly}>
							<span {...stylex.attrs(s.placeholder)}>{placeholder()}</span>
							<Show when={shortcut()}>
								<kbd {...kbd()}>{shortcut().toUpperCase()}</kbd>
							</Show>
						</Show>
					</div>
				</div>
				<DialogContent aria-label="Search" {...stylex.attrs(s.dialog)}>
					<Command
						query={query()}
						onQueryChange={changeQuery}
						filter="contains"
						onAction={run}
					>
						<div {...stylex.attrs(s.header, props.iconOnly && s.iconHeader)}>
							<IconSearch aria-hidden="true" {...stylex.attrs(s.glyph)} />
							<CommandInput
								aria-label={placeholder()}
								placeholder={placeholder()}
								{...stylex.attrs(s.input)}
							/>
							<kbd aria-hidden="true" {...kbd()}>
								Esc
							</kbd>
						</div>
						<div ref={fade} {...stylex.attrs(s.results)}>
							<CommandEmpty {...stylex.attrs(s.empty)}>
								{props.emptyMessage ?? 'No results found.'}
							</CommandEmpty>
							<CommandList
								aria-label="Search results"
								{...stylex.attrs(s.list)}
							>
								<ScrollArea styles={s.scroll}>
									<ScrollAreaViewport tabindex={-1} styles={s.viewport}>
										<ScrollAreaContent ref={highlight} styles={s.rows}>
											<span
												data-search-highlight
												aria-hidden="true"
												{...stylex.attrs(s.highlight)}
											/>
											<For each={props.items}>
												{(item) => {
													// Plain item records keep their icon; a store-backed one may swap it.
													const Icon = dynamic(() => item.icon, {
														static: isStatic(item, 'icon'),
													})
													return (
														<CommandItem
															value={item.id}
															label={item.title}
															keywords={[
																item.description ?? '',
																...(item.keywords ?? []),
															]}
															{...stylex.attrs(s.option)}
														>
															<Show when={item.icon}>
																<Icon
																	aria-hidden="true"
																	{...stylex.attrs(s.itemIcon)}
																/>
															</Show>
															<span {...stylex.attrs(s.text)}>
																<span {...stylex.attrs(s.title)}>
																	{item.title}
																</span>
																<Show when={item.description}>
																	<span {...stylex.attrs(s.description)}>
																		{item.description}
																	</span>
																</Show>
															</span>
														</CommandItem>
													)
												}}
											</For>
										</ScrollAreaContent>
									</ScrollAreaViewport>
									<ScrollAreaScrollbar />
								</ScrollArea>
							</CommandList>
						</div>
					</Command>
				</DialogContent>
			</Dialog>
		</div>
	)
}
