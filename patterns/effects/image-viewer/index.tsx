import {
	IconChevronLeft,
	IconChevronRight,
	IconMinus,
	IconPlus,
	IconX,
} from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import {
	Dialog,
	DialogBackdrop,
	DialogClose,
	DialogContent,
	DialogTitle,
} from '@ui-sdk/solid/dialog'
import { createMemo, createSignal, For, Show, untrack } from 'solid-js'

import { attachImageViewer } from './motion'
import { imageViewerStyles as s } from './styles'

export type ImageViewerImage = {
	src: string
	alt: string
	/** Intrinsic size: it sets the stage's aspect ratio before the image loads. */
	width: number
	height: number
	caption?: string
	/** A smaller picture of the same image for the gallery. */
	thumbnail?: { src: string; width?: number; height?: number }
}

export type ImageViewerProps = {
	images: ImageViewerImage[]
	/** Index of the open image (controlled); `null` is closed. */
	value?: number | null
	/** Index open at first (uncontrolled). */
	defaultValue?: number | null
	onValueChange?: (value: number | null) => void
	/** Names the gallery and the dialog. @default "Image gallery" */
	label?: string
	/** Thumbnail columns. @default min(3, images.length) */
	columns?: number
	/** Thumbnail cell shape (CSS aspect-ratio). @default "4 / 3" */
	aspectRatio?: string
	/** Renders the lightbox into this element instead of the body. */
	container?: HTMLElement
	styles?: stylex.StyleXStyles
}

/**
 * A thumbnail gallery whose pictures open into a lightbox: the picture flies
 * from its thumbnail to the stage and back. UI SDK's Dialog owns the modal
 * semantics (focus trap, Escape, scroll lock, focus back on the thumbnail); the
 * attachment owns zoom, pan, pinch, swipe and the arrow keys.
 */
export function ImageViewer(props: ImageViewerProps) {
	const [internal, setInternal] = createSignal<number | null>(
		props.defaultValue ?? null,
	)
	const current = () => {
		const value = props.value !== undefined ? props.value : internal()
		return value !== null && props.images[value] ? value : null
	}
	// The last image stays rendered while the lightbox plays its exit.
	const shown = createMemo<number>((previous) =>
		Math.max(0, Math.min(current() ?? previous ?? 0, props.images.length - 1)),
	)
	// So does the last picture if the list empties while the lightbox is open.
	const image = createMemo<ImageViewerImage | undefined>(
		(previous) => props.images[shown()] ?? previous,
	)
	const sources = createMemo(() => props.images.map((item) => item.src))
	const select = (value: number | null) => {
		if (props.value === undefined) setInternal(value)
		props.onValueChange?.(value)
	}
	const go = (direction: -1 | 1) => {
		const next = shown() + direction
		if (current() !== null && props.images[next]) select(next)
	}
	const thumbnails: (HTMLButtonElement | undefined)[] = []
	const origins: (HTMLImageElement | undefined)[] = []
	const label = () => props.label ?? 'Image gallery'

	return (
		<>
			<ul
				aria-label={label()}
				{...stylex.attrs(
					s.grid,
					s.columns(
						props.columns ?? Math.max(1, Math.min(3, props.images.length)),
					),
					props.styles,
				)}
			>
				<For each={props.images} keyed={(item) => item.src}>
					{(item, index) => (
						<li {...stylex.attrs(s.item)}>
							<button
								ref={(element) => {
									thumbnails[untrack(index)] = element
								}}
								type="button"
								aria-label={`Open ${item().alt}`}
								aria-haspopup="dialog"
								aria-expanded={current() === index() ? 'true' : 'false'}
								onClick={() => select(index())}
								{...stylex.attrs(
									s.thumb,
									s.ratio(props.aspectRatio ?? '4 / 3'),
								)}
							>
								<img
									ref={(element) => {
										origins[untrack(index)] = element
									}}
									src={item().thumbnail?.src ?? item().src}
									alt=""
									width={item().thumbnail?.width ?? item().width}
									height={item().thumbnail?.height ?? item().height}
									loading="lazy"
									draggable="false"
									{...stylex.attrs(s.thumbImage)}
								/>
							</button>
						</li>
					)}
				</For>
			</ul>
			<Dialog
				open={current() !== null}
				onOpenChange={(open) => {
					if (!open) select(null)
				}}
				container={props.container}
			>
				<DialogBackdrop {...stylex.attrs(s.backdrop)} />
				<DialogContent
					finalFocus={() => thumbnails[shown()] ?? null}
					ref={motion((element) =>
						attachImageViewer(element, {
							origin: () => origins[shown()] ?? null,
							navigate: go,
							close: () => select(null),
							sources,
						}),
					)}
					{...stylex.attrs(s.content)}
				>
					<DialogTitle {...stylex.attrs(s.screenReader)}>{label()}</DialogTitle>
					<div data-viewer-chrome="" {...stylex.attrs(s.chrome)}>
						<Show
							when={props.images.length > 1}
							fallback={<span {...stylex.attrs(s.spacer)} />}
						>
							<span aria-live="polite" {...stylex.attrs(s.counter)}>
								{shown() + 1} / {props.images.length}
							</span>
						</Show>
						<div {...stylex.attrs(s.group)}>
							<button
								type="button"
								data-viewer-action="zoom-out"
								aria-label="Zoom out"
								aria-disabled="true"
								{...stylex.attrs(s.control)}
							>
								<IconMinus
									aria-hidden="true"
									{...stylex.attrs(s.controlIcon)}
								/>
							</button>
							<button
								type="button"
								data-viewer-action="zoom-in"
								aria-label="Zoom in"
								{...stylex.attrs(s.control)}
							>
								<IconPlus aria-hidden="true" {...stylex.attrs(s.controlIcon)} />
							</button>
							<DialogClose aria-label="Close" {...stylex.attrs(s.control)}>
								<IconX aria-hidden="true" {...stylex.attrs(s.controlIcon)} />
							</DialogClose>
						</div>
					</div>
					<div data-viewer-viewport="" {...stylex.attrs(s.viewport)}>
						<div
							data-viewer-stage=""
							data-index={shown()}
							data-width={image()!.width}
							data-height={image()!.height}
							{...stylex.attrs(s.stage)}
						>
							<img
								data-viewer-image=""
								src={image()!.src}
								alt={image()!.alt}
								draggable="false"
								{...stylex.attrs(s.image)}
							/>
						</div>
					</div>
					<div data-viewer-chrome="" {...stylex.attrs(s.chrome)}>
						<Show
							when={props.images.length > 1}
							fallback={
								<span aria-live="polite" {...stylex.attrs(s.caption)}>
									{image()!.caption ?? image()!.alt}
								</span>
							}
						>
							<button
								type="button"
								aria-label="Previous image"
								aria-disabled={shown() === 0 ? 'true' : 'false'}
								onClick={() => go(-1)}
								{...stylex.attrs(s.control)}
							>
								<IconChevronLeft
									aria-hidden="true"
									{...stylex.attrs(s.controlIcon)}
								/>
							</button>
							<span aria-live="polite" {...stylex.attrs(s.caption)}>
								{image()!.caption ?? image()!.alt}
							</span>
							<button
								type="button"
								aria-label="Next image"
								aria-disabled={
									shown() === props.images.length - 1 ? 'true' : 'false'
								}
								onClick={() => go(1)}
								{...stylex.attrs(s.control)}
							>
								<IconChevronRight
									aria-hidden="true"
									{...stylex.attrs(s.controlIcon)}
								/>
							</button>
						</Show>
					</div>
				</DialogContent>
			</Dialog>
		</>
	)
}
