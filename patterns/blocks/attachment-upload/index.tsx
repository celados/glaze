import type { JSX } from '@solidjs/web'

import {
	IconCheck,
	IconExternalLink,
	IconFileImage,
	IconLink,
	IconLoaderCircle,
	IconMic,
	IconPaperclip,
	IconPause,
	IconPlay,
	IconRotateCcw,
	IconUpload,
	IconX,
} from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'
import * as stylex from '@stylexjs/stylex'
import {
	Dialog,
	DialogBackdrop,
	DialogClose,
	DialogContent,
} from '@ui-sdk/solid/dialog'
import {
	FileInput,
	FileInputDropzone,
	FileInputTrigger,
} from '@ui-sdk/solid/file-input'
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	For,
	Match,
	onCleanup,
	Show,
	Switch,
	untrack,
} from 'solid-js'

import { compactPress } from '../../shared/compact-motion'
import { prefersReducedMotion } from '../../shared/media-query'
import { attachUploadList } from '../../shared/upload-list'
import { attachmentPreviewMarker, attachmentZoneMarker } from './markers.stylex'
import { attachAttachmentRow, flyFromThumbnail, flyToThumbnail } from './motion'
import { attachmentStyles as s } from './styles'
import {
	attachmentImageSource,
	attachmentKind,
	attachmentWaveform,
	formatAttachmentBytes,
	formatAttachmentDuration,
	formatAttachmentMaxSize,
	partitionAttachmentFiles,
	type AttachmentUploadItem,
	type AttachmentRejectReason,
	type AttachmentUploadKind,
	type AttachmentUploadStatus,
} from './utils'
export type {
	AttachmentUploadItem,
	AttachmentRejectReason,
	AttachmentUploadKind,
	AttachmentUploadStatus,
}
export type AttachmentUploadClassNames = {
	dropzone?: string
	list?: string
	row?: string
}
export type AttachmentUploadProps = {
	value?: AttachmentUploadItem[]
	defaultValue?: AttachmentUploadItem[]
	onValueChange?: (items: AttachmentUploadItem[]) => void
	onFilesAdded?: (items: AttachmentUploadItem[], files: File[]) => void
	onFilesRejected?: (files: File[], reason: AttachmentRejectReason) => void
	onRemove?: (item: AttachmentUploadItem) => void
	onRetry?: (item: AttachmentUploadItem) => void
	playingId?: string
	onAudioToggle?: (item: AttachmentUploadItem) => void
	accept?: string
	multiple?: boolean
	maxFiles?: number
	maxFileSize?: number
	disabled?: boolean
	title?: string
	description?: string
	attachmentsLabel?: string
	class?: string
	classNames?: AttachmentUploadClassNames
}
type ActionState = 'idle' | 'uploading' | 'complete' | 'failed' | 'removing'
/** A button with a tooltip above it. */
function TipButton(props: {
	tip: string
	label: string
	look: stylex.StyleXStyles[]
	onClick: () => void
	children: JSX.Element
}) {
	const press = compactPress(0.92)
	return (
		<Tooltip delay={100}>
			<TooltipTrigger
				render={(trigger) => (
					<button
						{...trigger}
						ref={[trigger.ref, press]}
						type="button"
						aria-label={props.label}
						onClick={() => props.onClick()}
						{...stylex.props(...props.look)}
					>
						{props.children}
					</button>
				)}
			/>
			<TooltipContent side="top">{props.tip}</TooltipContent>
		</Tooltip>
	)
}
function RowAction(props: {
	label: string
	state: ActionState
	retryable: boolean
	onClick: () => void
}) {
	return (
		<Switch
			fallback={
				<TipButton
					tip="Remove attachment"
					label={`Remove ${props.label}`}
					look={[s.action, s.idleAction]}
					onClick={props.onClick}
				>
					<IconX {...stylex.props(s.glyph16)} />
				</TipButton>
			}
		>
			<Match when={props.state === 'uploading'}>
				<span aria-hidden="true" {...stylex.props(s.actionPlaceholder)} />
			</Match>
			<Match when={props.state === 'complete'}>
				<span
					data-complete-mark
					role="status"
					aria-label={`Upload complete for ${props.label}`}
					{...stylex.props(s.action, s.completeAction)}
				>
					<IconCheck {...stylex.props(s.glyph16)} />
				</span>
			</Match>
			<Match when={props.state === 'removing'}>
				<span
					role="status"
					aria-label={`Removing ${props.label}`}
					{...stylex.props(s.action)}
				>
					<span data-removing-spinner {...stylex.props(s.spinner)}>
						<IconLoaderCircle {...stylex.props(s.glyph16)} />
					</span>
				</span>
			</Match>
			<Match when={props.state === 'failed' && props.retryable}>
				<TipButton
					tip="Retry upload"
					label={`Retry ${props.label}`}
					look={[s.action, s.failedAction]}
					onClick={props.onClick}
				>
					<IconRotateCcw {...stylex.props(s.glyph16)} />
				</TipButton>
			</Match>
		</Switch>
	)
}
function ImageThumbnail(props: {
	item: AttachmentUploadItem
	onPreview: (item: AttachmentUploadItem, source: HTMLElement) => void
}) {
	const src = () => attachmentImageSource(props.item),
		press = compactPress(0.94)
	return (
		<Show
			when={src()}
			fallback={
				<span aria-hidden="true" {...stylex.props(s.imageFallback)}>
					<IconFileImage {...stylex.props(s.glyph16)} />
				</span>
			}
		>
			<Tooltip delay={160}>
				<TooltipTrigger
					render={(trigger) => (
						<button
							{...trigger}
							ref={[trigger.ref, press]}
							type="button"
							aria-label={`Preview ${props.item.name}`}
							onClick={(event) => {
								props.onPreview(
									props.item,
									event.currentTarget.querySelector('img')!,
								)
							}}
							{...stylex.props(s.imageButton)}
						>
							<img
								data-attachment-thumbnail={props.item.id}
								src={src()}
								alt=""
								{...stylex.props(s.thumbnail)}
							/>
						</button>
					)}
				/>
				{/* The picture is decoration; the tip's text is what it says. */}
				<TooltipContent side="top" styles={s.tooltip}>
					<span {...stylex.props(s.tooltipContent)}>
						<img src={src()} alt="" {...stylex.props(s.tooltipImage)} />
						<span {...stylex.props(s.tooltipLabel)}>Click to preview</span>
					</span>
				</TooltipContent>
			</Tooltip>
		</Show>
	)
}
function AttachmentRow(props: {
	item: AttachmentUploadItem
	playing: boolean
	uploading: boolean
	complete: boolean
	removing: boolean
	arrival: number
	onAudioToggle?: AttachmentUploadProps['onAudioToggle']
	onImagePreview: (item: AttachmentUploadItem, source: HTMLElement) => void
	onRemove: (item: AttachmentUploadItem) => void
	onRetry?: AttachmentUploadProps['onRetry']
	class?: string
}) {
	const action = (): ActionState =>
			props.removing
				? 'removing'
				: props.uploading
					? 'uploading'
					: props.complete
						? 'complete'
						: props.item.status === 'failed'
							? 'failed'
							: 'idle',
		failed = () => props.item.status === 'failed',
		progress = () =>
			props.item.duration && props.item.duration > 0
				? Math.min(
						1,
						Math.max(0, (props.item.currentTime ?? 0) / props.item.duration),
					)
				: 0,
		attach = motion(attachAttachmentRow),
		press = compactPress(0.94),
		attrs = () => stylex.props(s.row)
	return (
		<li
			ref={attach}
			data-upload-row={props.item.id}
			data-arrival={props.arrival}
			data-uploading={props.uploading ? 'true' : 'false'}
			data-complete={props.complete ? 'true' : 'false'}
			data-playing={props.playing ? 'true' : 'false'}
			data-action-state={action()}
			{...attrs()}
			class={[attrs().class, props.class]}
		>
			<div {...stylex.props(s.rowContent)}>
				<Show when={failed()}>
					<span aria-hidden="true" {...stylex.props(s.failureTint)} />
				</Show>
				<Show
					when={props.item.kind === 'image'}
					fallback={
						<span aria-hidden="true" {...stylex.props(s.fileIcon)}>
							<Switch fallback={<IconPaperclip {...stylex.props(s.glyph16)} />}>
								<Match when={props.item.kind === 'link'}>
									<IconLink {...stylex.props(s.glyph16)} />
								</Match>
								<Match when={props.item.kind === 'audio'}>
									<IconMic {...stylex.props(s.glyph16)} />
								</Match>
							</Switch>
						</span>
					}
				>
					<ImageThumbnail item={props.item} onPreview={props.onImagePreview} />
				</Show>
				<Show
					when={props.item.kind === 'audio'}
					fallback={
						<>
							<span {...stylex.props(s.text)}>
								<span {...stylex.props(s.name)}>{props.item.name}</span>
								<Show when={failed()}>
									<span {...stylex.props(s.failureText)}>
										{props.item.error ?? 'Upload failed'}
									</span>
								</Show>
							</span>
							<span {...stylex.props(s.size)}>
								{props.item.kind === 'link'
									? 'Web'
									: formatAttachmentBytes(props.item.size)}
							</span>
							<Show when={props.item.kind === 'link' && props.item.href}>
								<a
									href={props.item.href}
									target="_blank"
									rel="noreferrer noopener"
									aria-label={`Open ${props.item.name}`}
									{...stylex.props(s.external)}
								>
									<IconExternalLink {...stylex.props(s.glyph16)} />
								</a>
							</Show>
						</>
					}
				>
					<span {...stylex.props(s.audioTime)}>
						{formatAttachmentDuration(props.item.currentTime)}
					</span>
					<span aria-hidden="true" {...stylex.props(s.waveform)}>
						<For
							each={attachmentWaveform.map((height, index) => ({
								height,
								index,
							}))}
						>
							{(bar) => (
								<span
									data-wave-bar
									{...stylex.props(
										s.waveBar,
										s.waveHeight(bar.height),
										bar.index / attachmentWaveform.length <= progress() &&
											s.wavePlayed,
									)}
								/>
							)}
						</For>
					</span>
					<span {...stylex.props(s.audioTime, s.duration)}>
						{formatAttachmentDuration(props.item.duration)}
					</span>
					<button
						ref={press}
						type="button"
						aria-label={`${props.playing ? 'Pause' : 'Play'} ${props.item.name}`}
						onClick={() => props.onAudioToggle?.(props.item)}
						{...stylex.props(s.playButton)}
					>
						<span data-audio-icon="play">
							<IconPlay
								{...stylex.props(s.glyph16, s.filledGlyph, s.playGlyph)}
							/>
						</span>
						<span data-audio-icon="pause">
							<IconPause {...stylex.props(s.glyph16, s.filledGlyph)} />
						</span>
					</button>
				</Show>
				<span
					data-attachment-progress
					role={props.uploading || props.complete ? 'progressbar' : undefined}
					aria-label={`Uploading ${props.item.name}`}
					{...stylex.props(s.progress)}
				/>
			</div>
			<RowAction
				label={props.item.name}
				state={action()}
				retryable={props.onRetry !== undefined}
				onClick={() => {
					if (action() === 'failed' && props.onRetry) props.onRetry(props.item)
					else props.onRemove(props.item)
				}}
			/>
		</li>
	)
}
export function AttachmentUpload(props: AttachmentUploadProps) {
	const id = createUniqueId(),
		[internal, setInternal] = createSignal<AttachmentUploadItem[]>(
			untrack(() => props.defaultValue ?? []),
		),
		[uploading, setUploading] = createSignal(new Set<string>()),
		[complete, setComplete] = createSignal(new Set<string>()),
		[removing, setRemoving] = createSignal(new Set<string>()),
		[preview, setPreview] = createSignal<AttachmentUploadItem | null>(null),
		// The previewed item stays shown while the dialog leaves.
		[shown, setShown] = createSignal<AttachmentUploadItem | null>(null)
	const items = () => props.value ?? internal(),
		max = () => props.maxFiles ?? 12,
		maxSize = () => props.maxFileSize ?? 500 * 1024 * 1024,
		maxReached = () => items().length >= max(),
		disabled = () => Boolean(props.disabled) || maxReached(),
		ids = createMemo(() => items().map((item) => item.id)),
		order = () => [...uploading()]
	const owned = new Map<string, string>(),
		timers = new Set<ReturnType<typeof setTimeout>>()
	let source: HTMLElement | undefined,
		image: HTMLImageElement | undefined,
		closeButton: HTMLButtonElement | undefined,
		alive = true
	const commit = (next: AttachmentUploadItem[]) => {
		if (props.value === undefined) setInternal(next)
		props.onValueChange?.(next)
	}
	const schedule = (run: () => void, delay: number) => {
		const timer = setTimeout(() => {
			timers.delete(timer)
			if (alive) run()
		}, delay)
		timers.add(timer)
	}
	const removeIds = (
		set: (fn: (old: Set<string>) => Set<string>) => unknown,
		ids: string[],
	) => set((old) => new Set([...old].filter((id) => !ids.includes(id))))
	const revoke = (id: string) => {
		const url = owned.get(id)
		if (url) {
			URL.revokeObjectURL(url)
			owned.delete(id)
		}
	}
	onCleanup(() => {
		alive = false
		for (const timer of timers) clearTimeout(timer)
		for (const url of owned.values()) URL.revokeObjectURL(url)
		owned.clear()
	})
	createEffect(
		() => ({ ids: items().map((item) => item.id), preview: preview()?.id }),
		(next) => {
			for (const id of owned.keys()) if (!next.ids.includes(id)) revoke(id)
			if (next.preview && !next.ids.includes(next.preview)) close()
		},
	)
	const add = (incoming: File[]) => {
		if (props.disabled || !incoming.length) return
		const remaining = Math.max(0, max() - items().length)
		if (!remaining) {
			props.onFilesRejected?.(incoming, 'max-files')
			return
		}
		const group = partitionAttachmentFiles(
			incoming,
			remaining,
			maxSize(),
			props.multiple ?? true,
		)
		if (group.oversized.length)
			props.onFilesRejected?.(group.oversized, 'too-large')
		if (group.excess.length) props.onFilesRejected?.(group.excess, 'max-files')
		const added: AttachmentUploadItem[] = group.accepted.map((file, index) => {
			const kind = attachmentKind(file),
				href = URL.createObjectURL(file),
				id = `${Date.now()}-${index}-${file.name}`
			owned.set(id, href)
			return {
				id,
				name: file.name,
				kind,
				size: file.size,
				previewUrl: kind === 'image' ? href : undefined,
				href,
				currentTime: kind === 'audio' ? 0 : undefined,
				duration: kind === 'audio' ? 0 : undefined,
				file,
			}
		})
		if (!added.length) return
		commit([...items(), ...added])
		const addedIds = added.map((item) => item.id)
		setUploading((old) => new Set([...old, ...addedIds]))
		// A controlled consumer can reject the entire proposal without changing its value signal.
		queueMicrotask(() => {
			if (!alive) return
			const accepted = new Set(untrack(items).map((item) => item.id))
			const rejected = addedIds.filter((id) => !accepted.has(id))
			for (const id of rejected) revoke(id)
			removeIds(setUploading, rejected)
		})
		schedule(
			() => {
				removeIds(setUploading, addedIds)
				// Completion runs on a timer; read the list as it is then.
				const current = untrack(items)
				const live = addedIds.filter((id) =>
					current.some((item) => item.id === id),
				)
				setComplete((old) => new Set([...old, ...live]))
				schedule(() => removeIds(setComplete, addedIds), 1000)
			},
			prefersReducedMotion() ? 140 : 900,
		)
		props.onFilesAdded?.(added, group.accepted)
	}
	const remove = (item: AttachmentUploadItem) => {
		if (removing().has(item.id)) return
		setRemoving((old) => new Set([...old, item.id]))
		schedule(
			() =>
				// The exit animation ends on a timer; act on the state as it is then.
				untrack(() => {
					if (preview()?.id === item.id) close()
					removeIds(setUploading, [item.id])
					removeIds(setComplete, [item.id])
					commit(items().filter((entry) => entry.id !== item.id))
					props.onRemove?.(item)
					removeIds(setRemoving, [item.id])
				}),
			prefersReducedMotion() ? 140 : 420,
		)
	}
	const showPreview = (item: AttachmentUploadItem, element: HTMLElement) => {
		source = element
		setShown(item)
		setPreview(item)
		// The image mounts (or takes the new picture) on the next flush.
		requestAnimationFrame(() => {
			if (image && source && untrack(preview)) flyFromThumbnail(image, source)
		})
	}
	// Every close (Escape, the backdrop, the button, a removed item) comes
	// here, in the close's own task, so the flight back is part of the exit.
	const close = () => {
		if (!untrack(preview)) return
		if (image && source) flyToThumbnail(image, source)
		setPreview(null)
	}
	const list = motion((root: HTMLElement) =>
			attachUploadList(root, { kind: 'attachment' }),
		),
		rootAttrs = () => stylex.props(s.root),
		zoneAttrs = () => stylex.props(s.zone, attachmentZoneMarker),
		dropAttrs = () => stylex.props(s.dropzone)
	return (
		<Dialog
			open={preview() !== null}
			onOpenChange={(open) => {
				if (!open) close()
			}}
		>
			<div {...rootAttrs()} class={[rootAttrs().class, props.class]}>
				{/* UI SDK takes the files (picker, drop, paste); the value stays
				    empty and each accepted batch goes to \`add\`, which applies the
				    size and count limits. */}
				<FileInput
					value={[]}
					onValueChange={(_, details) => add([...details.added])}
					accept={props.accept}
					multiple={props.multiple ?? true}
					disabled={disabled()}
				>
					<FileInputDropzone
						{...zoneAttrs()}
						class={[zoneAttrs().class, props.classNames?.dropzone]}
					>
						<FileInputTrigger {...dropAttrs()}>
							<span aria-hidden="true" {...stylex.props(s.dropInner)} />
							<span
								data-attachment-upload-icon
								aria-hidden="true"
								{...stylex.props(s.uploadIcon)}
							>
								<IconUpload {...stylex.props(s.glyph18)} />
							</span>
							<span {...stylex.props(s.title)}>
								{maxReached()
									? 'Attachment limit reached'
									: (props.title ?? 'Drag and drop or browse files')}
							</span>
							<span {...stylex.props(s.description)}>
								{maxReached()
									? `${items().length} of ${max()} attachments added`
									: (props.description ??
										`Maximum ${formatAttachmentMaxSize(maxSize())} file size`)}
							</span>
						</FileInputTrigger>
					</FileInputDropzone>
				</FileInput>
				<Show when={items().length > 0}>
					<section
						aria-labelledby={`${id}-attachments`}
						{...stylex.props(s.section)}
					>
						<h3 id={`${id}-attachments`} {...stylex.props(s.heading)}>
							{props.attachmentsLabel ?? 'Attachments'}
						</h3>
						<ul
							ref={list}
							{...stylex.props(s.list)}
							class={[stylex.props(s.list).class, props.classNames?.list]}
						>
							<For each={ids()}>
								{(id) => {
									const initial = untrack(() =>
										items().find((item) => item.id === id)!,
									)
									return (
										<AttachmentRow
											item={items().find((item) => item.id === id) ?? initial}
											playing={props.playingId === id}
											uploading={
												uploading().has(id) ||
												items().find((item) => item.id === id)?.status ===
													'uploading'
											}
											complete={
												complete().has(id) ||
												items().find((item) => item.id === id)?.status ===
													'complete'
											}
											removing={removing().has(id)}
											arrival={order().indexOf(id)}
											onAudioToggle={props.onAudioToggle}
											onImagePreview={showPreview}
											onRemove={remove}
											onRetry={props.onRetry}
											class={props.classNames?.row}
										/>
									)
								}}
							</For>
						</ul>
					</section>
				</Show>
			</div>
			<DialogBackdrop {...stylex.props(s.backdrop)} />
			<DialogContent
				aria-label={`Preview of ${shown()?.name ?? 'attachment'}`}
				initialFocus={() => closeButton}
				finalFocus={() => source?.closest('button') ?? undefined}
				{...stylex.props(s.dialog, attachmentPreviewMarker)}
			>
				<Show when={shown()}>
					{(item) => (
						<img
							ref={(node) => {
								image = node
							}}
							src={attachmentImageSource(item())}
							alt={item().name}
							{...stylex.props(s.previewImage)}
						/>
					)}
				</Show>
				<DialogClose
					ref={(node: HTMLButtonElement) => {
						closeButton = node
					}}
					aria-label="Close image preview"
					{...stylex.props(s.previewClose)}
				>
					<IconX {...stylex.props(s.glyph16)} />
				</DialogClose>
			</DialogContent>
		</Dialog>
	)
}
