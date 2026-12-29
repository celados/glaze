import type { JSX } from '@solidjs/web'

import { IconX } from '@celados/glaze/icons'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import * as stylex from '@stylexjs/stylex'
import {
	Dialog,
	DialogBackdrop,
	DialogClose,
	DialogContent,
	DialogTitle,
	DialogTrigger,
} from '@ui-sdk/solid/dialog'
import {
	createEffect,
	createMemo,
	createSignal,
	For,
	Show,
	onCleanup,
	untrack,
} from 'solid-js'

import { compactMotion, compactPress } from '../../shared/compact-motion'
import { folderDialogMarker } from './markers.stylex'
import { attachProjectFolder, createFolderTransfer } from './motion'
import { projectFolderStyles as s } from './styles'

// beUI's project folder (components/motion/project-folder.tsx) on UI SDK: a
// folder whose files fan out on hover or focus and, pressed, fly into a
// dialog's grid. The folder is the Dialog's trigger; UI SDK owns modality,
// Escape and outside press, and focus back to the folder. Enter and exit are
// CSS on `data-starting-style` / `data-ending-style`; the files' flight between
// the page and the top layer is motion.ts's transfer.
export type ProjectFolderPreview = { id: string; content: JSX.Element }
export type ProjectFolderProps = {
	title: string
	description?: string
	previews?: ProjectFolderPreview[]
	count?: number
	itemLabel?: string
	open?: boolean
	defaultOpen?: boolean
	onOpenChange?: (open: boolean) => void
	expanded?: boolean
	defaultExpanded?: boolean
	onExpandedChange?: (expanded: boolean) => void
	onClick?: () => void
	disabled?: boolean
	ariaLabel?: string
	class?: string
}
export function ProjectFolder(props: ProjectFolderProps) {
	const [internal, setInternal] = createSignal(
			untrack(() => props.defaultOpen ?? false),
		),
		[internalExpanded, setInternalExpanded] = createSignal(
			untrack(() => props.defaultExpanded ?? false),
		)
	const expanded = () => props.expanded ?? internalExpanded(),
		open = () => (props.open ?? internal()) || expanded(),
		// JSX-bearing getters must run under this owner, never from a click callback.
		previews = createMemo(() => props.previews ?? []),
		visible = () => previews().slice(0, 5)
	const setOpen = (next: boolean) => {
		if (props.disabled) return
		if (props.open === undefined) setInternal(next)
		props.onOpenChange?.(next)
	}
	const transfer = createFolderTransfer()
	onCleanup(transfer.dispose)
	let root: HTMLButtonElement | undefined,
		dialog: HTMLElement | undefined,
		hovered = false,
		focused = false,
		restoring = false,
		closing = false,
		disposed = false
	onCleanup(() => {
		disposed = true
	})
	const setExpanded = (next: boolean) => {
		if (next && (props.disabled || !previews().length)) return
		const scope = next ? root : dialog
		if (scope) transfer.capture(scope)
		if (!next) {
			closing = true
			restoring = true
			setOpen(false)
		}
		if (props.expanded === undefined) setInternalExpanded(next)
		props.onExpandedChange?.(next)
	}
	let initialized = false,
		destinationFrame = 0
	onCleanup(() => destinationFrame && cancelAnimationFrame(destinationFrame))
	createEffect(expanded, (next) => {
		cancelAnimationFrame(destinationFrame)
		const settle = () => {
			if (disposed || next !== expanded()) return
			const destination = next ? dialog : root
			if (!destination?.isConnected) {
				destinationFrame = requestAnimationFrame(settle)
				return
			}
			if (!initialized) {
				initialized = true
				transfer.remember(destination)
				return
			}
			if (!transfer.hasActive()) transfer.begin()
			void transfer.play(destination).then(() => {
				if (disposed) return
				if (!next) closing = false
			})
		}
		destinationFrame = requestAnimationFrame(settle)
	})
	const attach = compactMotion(open, attachProjectFolder),
		press = compactPress(0.98),
		count = () => props.count ?? previews().length,
		itemLabel = () => `${props.itemLabel ?? 'file'}${count() === 1 ? '' : 's'}`
	return (
		<Dialog open={expanded()} onOpenChange={(next) => setExpanded(next)}>
			<DialogTrigger
				ref={(element) => {
					root = element as HTMLButtonElement
					attach(element)
					press(element)
				}}
				disabled={props.disabled}
				tabindex={expanded() ? -1 : undefined}
				aria-label={props.ariaLabel ?? `Open ${props.title}`}
				onPointerEnter={(event) => {
					if (
						event.pointerType === 'mouse' &&
						matchMedia('(hover: hover) and (pointer: fine)').matches
					) {
						hovered = true
						setOpen(true)
					}
				}}
				onPointerLeave={() => {
					hovered = false
					if (!expanded() && !closing) setOpen(focused)
				}}
				onFocus={() => {
					// Focus coming back as the dialog closes leaves the fan closing.
					if (restoring) {
						restoring = false
						focused = false
						return
					}
					focused = true
					setOpen(true)
				}}
				onBlur={() => {
					focused = false
					if (!expanded() && !closing) setOpen(hovered)
				}}
				onClick={() => {
					setOpen(true)
					props.onClick?.()
				}}
				class={[stylex.attrs(s.root).class, props.class]}
			>
				<span data-folder-back {...stylex.attrs(s.back)} />
				<For each={visible()}>
					{(item) => (
						<span
							data-folder-file
							data-folder-transfer={item.id}
							aria-hidden="true"
							{...stylex.attrs(s.file)}
						>
							<Show when={!expanded()}>{item.content}</Show>
						</span>
					)}
				</For>
				<span data-folder-front {...stylex.attrs(s.front)}>
					<span {...stylex.attrs(s.heading)}>{props.title}</span>
					<span {...stylex.attrs(s.footer)}>
						<span {...stylex.attrs(s.countLabel)}>
							{count()} {itemLabel()}
						</span>
						<span {...stylex.attrs(s.description)}>
							{props.description ?? 'Updated recently'}
						</span>
					</span>
				</span>
			</DialogTrigger>
			<DialogBackdrop {...stylex.attrs(s.backdrop)} />
			<DialogContent
				ref={(element) => {
					dialog = element
				}}
				{...stylex.attrs(s.content, folderDialogMarker)}
			>
				<ScrollArea styles={s.scroll}>
					<ScrollAreaViewport styles={s.viewport}>
						<ScrollAreaContent>
							<div {...stylex.attrs(s.header)}>
								<div>
									<DialogTitle {...stylex.attrs(s.title)}>
										{props.title}
									</DialogTitle>
									<p {...stylex.attrs(s.count)}>
										{count()} {itemLabel()}
									</p>
								</div>
								<DialogClose
									aria-label={`Close ${props.title}`}
									{...stylex.attrs(s.close)}
								>
									<IconX size={16} />
								</DialogClose>
							</div>
							<div {...stylex.attrs(s.grid)}>
								<For each={visible()}>
									{(item) => (
										<span
											data-folder-transfer={item.id}
											{...stylex.attrs(s.expandedFile)}
										>
											<Show when={expanded()}>{item.content}</Show>
										</span>
									)}
								</For>
							</div>
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar />
				</ScrollArea>
			</DialogContent>
		</Dialog>
	)
}
