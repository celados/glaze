import type { JSX } from '@solidjs/web'

import {
	IconArrowDown,
	IconArrowUp,
	IconBookmark,
	IconFileText,
	IconFolder,
	IconFolderInput,
	IconFolderOpen,
	IconMoreHorizontal,
	IconPencil,
	IconUndo2,
} from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import { Popover, PopoverContent, PopoverTrigger } from '@celados/glaze/popover'
import * as stylex from '@stylexjs/stylex'
import {
	createEffect,
	createMemo,
	createSignal,
	For,
	onCleanup,
	Show,
	untrack,
} from 'solid-js'

import { aiSidebarStyles as s } from './ai-sidebar-styles'
import {
	attachResourceLayout,
	attachResourceMarquee,
} from './ai-sidebar.motion'
import {
	canContain,
	containsResource,
	findResource,
	flattenResources,
	moveResource,
	renameResource,
	type FlatResource,
	type DropTarget,
	type SidebarResource,
	type SidebarResourceMove,
	type SidebarResourceMoveCommands,
	type SidebarResourceMenuControls,
} from './sidebar-resource'
export type {
	SidebarResource,
	SidebarResourceMove,
	SidebarResourceKind,
	SidebarResourceDropPosition,
	SidebarResourceMoveCommands,
	SidebarResourceMenuControls,
} from './sidebar-resource'
export interface AISidebarProps {
	items?: SidebarResource[]
	defaultItems?: SidebarResource[]
	onItemsChange?: (items: SidebarResource[]) => void
	onMove?: (move: SidebarResourceMove) => void | Promise<void>
	onMoveError?: (error: unknown, move: SidebarResourceMove) => void
	onRename?: (item: SidebarResource, label: string) => void | Promise<void>
	activeId?: string | null
	defaultActiveId?: string | null
	onActiveChange?: (id: string) => void
	defaultExpandedIds?: string[]
	renderIcon?: (item: SidebarResource) => JSX.Element
	renderMenu?: (
		item: SidebarResource,
		controls: SidebarResourceMenuControls,
	) => JSX.Element
	ariaLabel?: string
	class?: string
}
type RowProps = {
	row: FlatResource
	active: boolean
	expanded: boolean
	focused: boolean
	draggingId: string | null
	dropTarget: DropTarget | null
	menuOpen: boolean
	moves: SidebarResourceMoveCommands
	renaming: boolean
	onDragEnd: () => void
	onDragOver: (
		event: DragEvent & { currentTarget: HTMLDivElement },
		row: FlatResource,
	) => void
	onDragStart: (event: DragEvent, id: string) => void
	onDrop: (event: DragEvent) => void
	onFocus: () => void
	onKeyDown: (event: KeyboardEvent) => void
	onMenuOpenChange: (open: boolean) => void
	onRenameCancel: () => void
	onRenameCommit: (label: string) => void
	onRenameStart: () => void
	onSelect: () => void
	onToggle: () => void
	renderIcon?: AISidebarProps['renderIcon']
	renderMenu?: AISidebarProps['renderMenu']
	setRef: (node: HTMLDivElement | null) => void
}
function ResourceMarquee(props: { active: boolean; label: string }) {
	const attach = motion(attachResourceMarquee)
	return (
		<span
			ref={attach}
			data-active={props.active ? 'true' : 'false'}
			{...stylex.attrs(s.label)}
		>
			<span data-marquee-track {...stylex.attrs(s.labelTrack)}>
				<span data-marquee-label>{props.label}</span>
				<span data-marquee-copy aria-hidden="true" hidden>
					{props.label}
				</span>
			</span>
		</span>
	)
}
function ResourceMenuAction(props: {
	label: string
	icon: JSX.Element
	onSelect: () => void
}) {
	return (
		<button
			type="button"
			onClick={() => props.onSelect()}
			{...stylex.attrs(s.menuAction)}
		>
			{props.icon}
			<span {...stylex.attrs(s.truncate)}>{props.label}</span>
		</button>
	)
}
function ResourceRow(props: RowProps) {
	const [hovered, setHovered] = createSignal(false),
		[touch, setTouch] = createSignal(false),
		[draft, setDraft] = createSignal(untrack(() => props.row.item.label))
	let input: HTMLInputElement | undefined
	let skipBlur = false
	let dragged = false
	const accepts = createMemo(() => canContain(props.row.item))
	const selected = createMemo(
		() => (!accepts() && props.active) || props.menuOpen,
	)
	const faded = createMemo(() => props.draggingId === props.row.item.id)
	const disabled = createMemo(() => Boolean(props.row.item.disabled))
	const drop = createMemo(() =>
		props.dropTarget?.id === props.row.item.id
			? props.dropTarget.position
			: null,
	)
	const hideTrigger = createMemo(
		() => !touch() && !hovered() && !props.menuOpen,
	)
	createEffect(
		() => true,
		() => {
			const query = matchMedia('(any-pointer: coarse)')
			const update = () =>
				setTouch(query.matches || navigator.maxTouchPoints > 0)
			update()
			query.addEventListener('change', update)
			return () => query.removeEventListener('change', update)
		},
	)
	createEffect(
		() => [props.renaming, props.row.item.label] as const,
		(value) => {
			if (!value[0]) return
			skipBlur = false
			setDraft(value[1])
			const frame = requestAnimationFrame(() => {
				input?.focus()
				input?.select()
			})
			return () => cancelAnimationFrame(frame)
		},
	)
	onCleanup(() => props.setRef(null))
	const run = (action: () => void) => () => {
		props.onMenuOpenChange(false)
		action()
	}

	const controls = (): SidebarResourceMenuControls => ({
		close: () => props.onMenuOpenChange(false),
		rename: run(props.onRenameStart),
		moves: props.moves,
	})
	return (
		<div
			ref={props.setRef}
			role="treeitem"
			data-resource-id={props.row.item.id}
			data-depth={props.row.depth}
			aria-level={props.row.depth + 1}
			aria-selected={accepts() ? undefined : props.active ? 'true' : 'false'}
			aria-expanded={
				accepts() ? (props.expanded ? 'true' : 'false') : undefined
			}
			aria-disabled={props.row.item.disabled ? 'true' : undefined}
			tabindex={props.focused ? 0 : -1}
			draggable={!props.row.item.disabled && !props.renaming ? 'true' : 'false'}
			data-menu-open={props.menuOpen ? 'true' : undefined}
			data-drop={drop() ?? undefined}
			data-dragging={faded() ? 'true' : undefined}
			{...stylex.attrs(
				s.row,
				selected() && s.selected,
				disabled() && s.disabled,
				faded() && s.faded,
				drop() === 'inside' && s.dropInside,
				drop() === 'before' && s.before,
				drop() === 'after' && s.after,
				s.indent(`${12 + props.row.depth * 16}px`),
			)}
			onFocus={() => props.onFocus?.()}
			onKeyDown={(event) => props.onKeyDown?.(event)}
			onClick={(event) => {
				if (
					event.defaultPrevented ||
					dragged ||
					props.renaming ||
					props.row.item.disabled
				)
					return
				if (accepts()) props.onToggle()
				else props.onSelect()
			}}
			onDblClick={(event) => {
				if (accepts() || props.row.item.disabled) return
				event.preventDefault()
				props.onRenameStart()
			}}
			onMouseEnter={() => setHovered(true)}
			onMouseLeave={() => setHovered(false)}
			onDragStart={(event) => {
				dragged = true
				props.onDragStart(event, props.row.item.id)
			}}
			onDragEnd={() => {
				props.onDragEnd()
				requestAnimationFrame(() => {
					dragged = false
				})
			}}
			onDragOver={(event) => props.onDragOver(event, props.row)}
			onDrop={(event) => props.onDrop?.(event)}
		>
			<span aria-hidden="true" {...stylex.attrs(s.icon)}>
				{props.renderIcon?.(props.row.item) ??
					(accepts() ? (
						props.expanded ? (
							<IconFolderOpen {...stylex.attrs(s.glyph)} />
						) : (
							<IconFolder {...stylex.attrs(s.glyph)} />
						)
					) : props.row.item.kind === 'bookmark' ? (
						<IconBookmark {...stylex.attrs(s.glyph)} />
					) : (
						<IconFileText {...stylex.attrs(s.glyph)} />
					))}
			</span>
			<Show
				when={props.renaming}
				fallback={
					<ResourceMarquee
						active={hovered() || props.menuOpen}
						label={props.row.item.label}
					/>
				}
			>
				<input
					ref={(node) => {
						input = node
					}}
					value={draft()}
					aria-label={`Rename ${props.row.item.label}`}
					onInput={(event) => setDraft(event.currentTarget.value)}
					draggable="false"
					onClick={(event) => event.stopPropagation()}
					onDblClick={(event) => event.stopPropagation()}
					onBlur={() => {
						if (!skipBlur) props.onRenameCommit(draft())
					}}
					onKeyDown={(event) => {
						event.stopPropagation()
						if (event.key === 'Enter') {
							skipBlur = true
							props.onRenameCommit(draft())
						}
						if (event.key === 'Escape') {
							skipBlur = true
							props.onRenameCancel()
						}
					}}
					{...stylex.attrs(s.rename)}
				/>
			</Show>
			<Show when={!props.renaming && !props.row.item.disabled}>
				<Popover
					open={props.menuOpen}
					onOpenChange={(open) => props.onMenuOpenChange(open)}
				>
					<PopoverTrigger
						draggable="false"
						tabindex={-1}
						aria-label={`Actions for ${props.row.item.label}`}
						onClick={(event) => event.stopPropagation()}
						class={
							stylex.attrs(s.menuTrigger, hideTrigger() && s.triggerHidden)
								.class
						}
					>
						<IconMoreHorizontal aria-hidden="true" {...stylex.attrs(s.glyph)} />
					</PopoverTrigger>
					<PopoverContent
						aria-label={`Actions for ${props.row.item.label}`}
						side="bottom"
						align="end"
						sideOffset={8}
						// The row is clickable and draggable: render the panel at the
						// body so its presses and keys do not bubble into the row.
						container={typeof document === 'undefined' ? null : document.body}
						styles={s.menu}
					>
						<div data-sidebar-resource-menu={props.row.item.id}>
							{props.renderMenu?.(props.row.item, controls()) ?? (
								<>
									<ResourceMenuAction
										label="Rename"
										icon={<IconPencil {...stylex.attrs(s.menuGlyph)} />}
										onSelect={run(props.onRenameStart)}
									/>
									<Show
										when={
											props.moves.up ||
											props.moves.down ||
											props.moves.into ||
											props.moves.out
										}
									>
										<div aria-hidden="true" {...stylex.attrs(s.separator)} />
									</Show>
									<Show when={props.moves.up}>
										{(action) => (
											<ResourceMenuAction
												label="Move up"
												icon={<IconArrowUp {...stylex.attrs(s.menuGlyph)} />}
												onSelect={() => run(action())()}
											/>
										)}
									</Show>
									<Show when={props.moves.down}>
										{(action) => (
											<ResourceMenuAction
												label="Move down"
												icon={<IconArrowDown {...stylex.attrs(s.menuGlyph)} />}
												onSelect={() => run(action())()}
											/>
										)}
									</Show>
									<Show when={props.moves.into}>
										{(action) => (
											<ResourceMenuAction
												label={`Move into ${action().label}`}
												icon={
													<IconFolderInput {...stylex.attrs(s.menuGlyph)} />
												}
												onSelect={() => run(action().run)()}
											/>
										)}
									</Show>
									<Show when={props.moves.out}>
										{(action) => (
											<ResourceMenuAction
												label="Move out"
												icon={<IconUndo2 {...stylex.attrs(s.menuGlyph)} />}
												onSelect={() => run(action())()}
											/>
										)}
									</Show>
								</>
							)}
						</div>
					</PopoverContent>
				</Popover>
			</Show>
		</div>
	)
}
export function AISidebar(props: AISidebarProps) {
	const [items, setItems] = createSignal<SidebarResource[]>(
		untrack(() => props.items ?? props.defaultItems ?? []),
	)
	const [internalActive, setInternalActive] = createSignal<string | null>(
		untrack(() => props.defaultActiveId ?? null),
	)
	const [expanded, setExpanded] = createSignal(
		untrack(() => new Set(props.defaultExpandedIds ?? [])),
	)
	const [focus, setFocus] = createSignal<string | null>(
		untrack(() => props.activeId ?? props.defaultActiveId ?? null),
	)
	const [dragging, setDragging] = createSignal<string | null>(null),
		[drop, setDrop] = createSignal<DropTarget | null>(null),
		[menu, setMenu] = createSignal<string | null>(null),
		[rename, setRename] = createSignal<string | null>(null),
		[announcement, setAnnouncement] = createSignal('')
	const refs = new Map<string, HTMLDivElement>()
	let pending = false
	let disposed = false
	// External replacements and newer optimistic edits invalidate older rollback snapshots.
	let revision = 0
	onCleanup(() => {
		disposed = true
		revision++
	})
	const flat = createMemo(() => flattenResources(items(), expanded()))
	const focused = createMemo(() =>
		focus() !== null && flat().some((row) => row.item.id === focus())
			? focus()
			: (flat()[0]?.item.id ?? null),
	)
	const selected = () => props.activeId ?? internalActive()
	const layout = motion(attachResourceLayout)
	createEffect(
		() => props.items,
		(next) => {
			if (next && next !== untrack(items)) {
				revision++
				setItems(next)
			}
		},
	)
	createEffect(
		() => menu(),
		(id) => {
			if (!id) return
			const frame = requestAnimationFrame(() => {
				Array.from(
					document.querySelectorAll<HTMLElement>(
						'[data-sidebar-resource-menu]',
					),
				)
					.find((node) => node.dataset.sidebarResourceMenu === id)
					?.querySelector<HTMLElement>('button,a[href]')
					?.focus()
			})
			return () => cancelAnimationFrame(frame)
		},
	)
	const updateItems = (next: SidebarResource[]) => {
		revision++
		setItems(next)
		props.onItemsChange?.(next)
	}
	const performMove = async (move: SidebarResourceMove) => {
		if (pending) {
			setAnnouncement('Wait for the current move to finish.')
			return
		}
		const before = items()
		const next = moveResource(before, move)
		if (!next || next === before) return
		pending = true
		updateItems(next)
		const operationRevision = revision
		setDrop(null)
		setDragging(null)
		const moved = findResource(before, move.itemId)
		const target = move.targetId ? findResource(before, move.targetId) : null
		setAnnouncement(
			target
				? `Moved ${moved?.label ?? 'item'} ${move.position} ${target.label}.`
				: `Moved ${moved?.label ?? 'item'} to the top level.`,
		)
		try {
			await props.onMove?.(move)
		} catch (error) {
			if (disposed || operationRevision !== revision) return
			updateItems(before)
			setAnnouncement(`Move failed. ${moved?.label ?? 'Item'} was restored.`)
			props.onMoveError?.(error, move)
		} finally {
			pending = false
		}
	}
	const focusRow = (id: string) => {
		setFocus(id)
		requestAnimationFrame(() => refs.get(id)?.focus())
	}
	const select = (id: string) => {
		if (props.activeId === undefined) setInternalActive(id)
		props.onActiveChange?.(id)
	}
	const toggle = (id: string) =>
		setExpanded((current) => {
			const next = new Set(current)
			if (next.has(id)) next.delete(id)
			else next.add(id)
			return next
		})
	// The rename runs a microtask after the commit; bind the handler, the item and
	// the rollback snapshot at commit time rather than re-reading them later.
	const commitRename =
		(
			handler: AISidebarProps['onRename'],
			item: SidebarResource,
			label: string,
		) =>
		() => {
			if (!disposed) return handler?.(item, label)
		}
	const rollbackRename =
		(before: SidebarResource[], label: string, operationRevision: number) =>
		() => {
			if (disposed || operationRevision !== revision) return
			updateItems(before)
			setAnnouncement(`Rename failed. ${label} was restored.`)
		}
	// Commands reflect the order at the moment the row renders; the row prop that
	// calls this re-reads it whenever the order changes. Targets are bound as ids.
	const moveTo =
		(
			itemId: string,
			targetId: string,
			position: SidebarResourceMove['position'],
		) =>
		() => {
			void performMove({ itemId, targetId, position })
		}
	const moveCommands = (row: FlatResource): SidebarResourceMoveCommands => {
		if (row.item.disabled) return {}
		const index = flat().findIndex((value) => value.item.id === row.item.id)
		const previous = flat()[index - 1],
			next = flat()[index + 1]
		const commands: SidebarResourceMoveCommands = {}
		if (previous) commands.up = moveTo(row.item.id, previous.item.id, 'before')
		if (next) commands.down = moveTo(row.item.id, next.item.id, 'after')
		if (
			previous &&
			canContain(previous.item) &&
			previous.item.id !== row.parentId
		) {
			const inside = moveTo(row.item.id, previous.item.id, 'inside'),
				targetId = previous.item.id
			commands.into = {
				label: previous.item.label,
				run: () => {
					setExpanded((current) => new Set(current).add(targetId))
					inside()
				},
			}
		}
		if (row.parentId) commands.out = moveTo(row.item.id, row.parentId, 'after')
		return commands
	}
	const handleKeyDown = (event: KeyboardEvent, row: FlatResource) => {
		const index = flat().findIndex(({ item }) => item.id === row.item.id)
		const previous = flat()[index - 1]
		const next = flat()[index + 1]
		const moveModifier = event.altKey && event.shiftKey

		if (event.key === 'ArrowDown' && !moveModifier && next) {
			event.preventDefault()
			focusRow(next.item.id)
			return
		}
		if (event.key === 'ArrowUp' && !moveModifier && previous) {
			event.preventDefault()
			focusRow(previous.item.id)
			return
		}
		if (event.key === 'Home' && flat()[0]) {
			event.preventDefault()
			focusRow(flat()[0].item.id)
			return
		}
		if (event.key === 'End' && flat().at(-1)) {
			event.preventDefault()
			focusRow(flat().at(-1)?.item.id ?? row.item.id)
			return
		}

		if (row.item.disabled) {
			if (event.key === 'ArrowLeft' && row.parentId) {
				event.preventDefault()
				focusRow(row.parentId)
			} else if (
				moveModifier ||
				['ArrowRight', 'Enter', ' ', 'F2', 'ContextMenu'].includes(event.key) ||
				(event.shiftKey && event.key === 'F10')
			) {
				event.preventDefault()
			}
			return
		}

		if (moveModifier && event.key === 'ArrowUp' && previous) {
			event.preventDefault()
			void performMove({
				itemId: row.item.id,
				targetId: previous.item.id,
				position: 'before',
			})
			return
		}
		if (moveModifier && event.key === 'ArrowDown' && next) {
			event.preventDefault()
			void performMove({
				itemId: row.item.id,
				targetId: next.item.id,
				position: 'after',
			})
			return
		}
		if (
			moveModifier &&
			event.key === 'ArrowRight' &&
			previous &&
			canContain(previous.item)
		) {
			event.preventDefault()
			setExpanded((current) => new Set(current).add(previous.item.id))
			void performMove({
				itemId: row.item.id,
				targetId: previous.item.id,
				position: 'inside',
			})
			return
		}
		if (moveModifier && event.key === 'ArrowLeft' && row.parentId) {
			event.preventDefault()
			void performMove({
				itemId: row.item.id,
				targetId: row.parentId,
				position: 'after',
			})
			return
		}

		if (event.key === 'ArrowRight' && canContain(row.item)) {
			event.preventDefault()
			if (!expanded().has(row.item.id)) toggle(row.item.id)
			else if (next?.parentId === row.item.id) focusRow(next.item.id)
		} else if (event.key === 'ArrowLeft') {
			event.preventDefault()
			if (expanded().has(row.item.id)) toggle(row.item.id)
			else if (row.parentId) focusRow(row.parentId)
		} else if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault()
			if (canContain(row.item)) toggle(row.item.id)
			else select(row.item.id)
		} else if (event.key === 'F2') {
			event.preventDefault()
			setRename(row.item.id)
		} else if (
			event.key === 'ContextMenu' ||
			(event.shiftKey && event.key === 'F10')
		) {
			event.preventDefault()
			setMenu(row.item.id)
		}
	}
	const finishDrop = (event: DragEvent) => {
		event.preventDefault()
		event.stopPropagation()
		const source = dragging(),
			target = drop()
		if (source && target)
			void performMove({
				itemId: source,
				targetId: target.id,
				position: target.position,
			})
	}
	return (
		<>
			<div
				ref={layout}
				data-sidebar-hide-collapsed
				role="tree"
				aria-label={props.ariaLabel ?? 'Resources'}
				aria-multiselectable="false"
				onDragOver={(event) => {
					if (!dragging() || event.target !== event.currentTarget) return
					event.preventDefault()
					setDrop({ id: null, position: 'after' })
				}}
				onDrop={finishDrop}
				{...stylex.attrs(s.tree, dragging() !== null && s.dragging)}
				class={[
					stylex.attrs(s.tree, dragging() !== null && s.dragging).class,
					props.class,
				]}
			>
				<For each={flat()} keyed={(row) => row.item.id}>
					{(row) => {
						// Key by resource identity so immutable tree edits preserve focus and row controllers.
						const id = untrack(() => row().item.id)
						return (
							<ResourceRow
								row={row()}
								active={selected() === id}
								expanded={expanded().has(id)}
								focused={focused() === id}
								draggingId={dragging()}
								dropTarget={drop()}
								menuOpen={menu() === id}
								moves={moveCommands(row())}
								renaming={rename() === id}
								onFocus={() => setFocus(id)}
								onSelect={() => select(id)}
								onToggle={() => toggle(id)}
								onKeyDown={(event) => handleKeyDown(event, row())}
								onRenameStart={() => setRename(id)}
								onRenameCancel={() => setRename(null)}
								onRenameCommit={(label) => {
									const trimmed = label.trim()
									setRename(null)
									if (!trimmed || trimmed === row().item.label) return
									const before = items(),
										item = row().item
									updateItems(renameResource(before, id, trimmed))
									void Promise.resolve()
										.then(commitRename(props.onRename, item, trimmed))
										.catch(rollbackRename(before, item.label, revision))
								}}
								onMenuOpenChange={(open) => {
									setMenu(open ? id : null)
									if (!open) focusRow(id)
								}}
								onDragStart={(event, itemId) => {
									setDragging(itemId)
									if (event.dataTransfer) {
										event.dataTransfer.effectAllowed = 'move'
										event.dataTransfer.setData('text/plain', itemId)
									}
								}}
								onDragEnd={() => {
									setDragging(null)
									setDrop(null)
								}}
								onDragOver={(event, targetRow) => {
									const sourceId = dragging()
									if (!sourceId || sourceId === targetRow.item.id) return
									const source = findResource(items(), sourceId)
									if (source && containsResource(source, targetRow.item.id))
										return
									event.preventDefault()
									event.stopPropagation()
									const rect = event.currentTarget.getBoundingClientRect()
									const ratio = (event.clientY - rect.top) / rect.height
									const position =
										!targetRow.item.disabled &&
										canContain(targetRow.item) &&
										ratio >= 0.25 &&
										ratio <= 0.75
											? 'inside'
											: ratio < 0.5
												? 'before'
												: 'after'
									setDrop({ id: targetRow.item.id, position })
								}}
								onDrop={finishDrop}
								renderIcon={props.renderIcon}
								renderMenu={props.renderMenu}
								setRef={(node) => {
									if (node) refs.set(id, node)
									else refs.delete(id)
								}}
							/>
						)
					}}
				</For>
				<Show when={dragging()}>
					<div
						aria-hidden="true"
						data-active={drop()?.id === null ? 'true' : undefined}
						{...stylex.attrs(s.topLevel, drop()?.id === null && s.topActive)}
					>
						Move to top level
					</div>
				</Show>
			</div>
			<span {...stylex.attrs(s.sr)} aria-live="polite">
				{announcement()}
			</span>
		</>
	)
}
