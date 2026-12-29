import { FileThumbnail } from '@celados/glaze/file-thumbnail'
import {
	IconCircleAlert,
	IconCircleCheck,
	IconFileArchive,
	IconFileHeadphone,
	IconFileCodeCorner,
	IconFile,
	IconFileImage,
	IconFileSpreadsheet,
	IconFileText,
	IconFilePlay,
	IconLoaderCircle,
	IconRotateCcw,
	IconCloudUpload,
	IconX,
} from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import {
	Progress,
	ProgressIndicator,
	ProgressTrack,
} from '@celados/glaze/progress'
import { fileInputStyle } from '@celados/glaze/stylex/file-input'
import * as stylex from '@stylexjs/stylex'
import {
	createFileInputController,
	FileInput,
	FileInputDropzone,
	FileInputTrigger,
} from '@ui-sdk/solid/file-input'
import { createMemo, createSignal, For, Show, untrack } from 'solid-js'

import { attachUploadList } from '../../shared/upload-list'
import { dropzoneMarker } from './markers.stylex'
import { attachFileUploadRow } from './motion'
import { fileUploadStyles as s } from './styles'
import {
	clampUploadProgress,
	formatUploadBytes,
	uploadFileIcon,
	uploadFileKind,
	type FileUploadItem as UploadQueueItem,
	type FileUploadStatus as UploadQueueStatus,
} from './utils'
export type { UploadQueueItem, UploadQueueStatus }
export type UploadQueueVariant = 'default' | 'centered'
export type UploadQueueClassNames = Partial<
	Record<
		| 'root'
		| 'dropzone'
		| 'queue'
		| 'item'
		| 'leading'
		| 'content'
		| 'name'
		| 'meta'
		| 'progress'
		| 'action',
		string
	>
>
export type UploadQueueProps = {
	value?: UploadQueueItem[]
	defaultValue?: UploadQueueItem[]
	onValueChange?: (items: UploadQueueItem[]) => void
	onFilesAdded?: (items: UploadQueueItem[], files: File[]) => void
	onRemove?: (item: UploadQueueItem) => void
	onRetry?: (item: UploadQueueItem) => void
	accept?: string
	multiple?: boolean
	maxFiles?: number
	disabled?: boolean
	variant?: UploadQueueVariant
	title?: string
	description?: string
	browseLabel?: string
	class?: string
	classNames?: UploadQueueClassNames
}
export function createUploadQueueItem(file: File, index = 0): UploadQueueItem {
	return {
		id: `${Date.now()}-${index}-${file.name}`,
		name: file.name,
		size: file.size,
		type: file.type,
		progress: 0,
		status: 'uploading',
		file,
	}
}
const fileIcons = {
	file: IconFile,
	image: IconFileImage,
	video: IconFilePlay,
	audio: IconFileHeadphone,
	archive: IconFileArchive,
	spreadsheet: IconFileSpreadsheet,
	text: IconFileText,
	code: IconFileCodeCorner,
}
function FileUploadRow(props: {
	item: UploadQueueItem
	onRemove: (item: UploadQueueItem) => void
	onRetry: (item: UploadQueueItem) => void
	classNames?: UploadQueueClassNames
}) {
	const status = () => props.item.status ?? 'queued',
		progress = () =>
			status() === 'uploading' && props.item.progress == null
				? null
				: clampUploadProgress(props.item.progress, status()),
		showProgress = () => status() === 'uploading' || status() === 'success',
		leading = createMemo(() => fileIcons[uploadFileIcon(props.item)]),
		success = createMemo(() => status() === 'success'),
		attach = motion(attachFileUploadRow)
	const attrs = (
		part: 'item' | 'leading' | 'content' | 'name' | 'meta' | 'action',
	) => {
		const base = stylex.attrs(s[part])
		return { ...base, class: [base.class, props.classNames?.[part]] }
	}
	return (
		<li
			ref={attach}
			data-upload-row={props.item.id}
			data-status={status()}
			data-progress={progress()}
			{...attrs('item')}
		>
			<div {...stylex.attrs(s.itemRow)}>
				<Show
					when={props.item.file}
					fallback={
						<div {...attrs('leading')}>
							{(() => {
								const Icon = leading()
								return <Icon {...stylex.attrs(s.glyph20)} />
							})()}
						</div>
					}
				>
					{(file) => <FileThumbnail file={file()} size={44} />}
				</Show>
				<div {...attrs('content')}>
					<div {...stylex.attrs(s.itemHeader)}>
						<div {...stylex.attrs(s.itemText)}>
							<p {...attrs('name')}>{props.item.name}</p>
							<p {...attrs('meta')}>
								{uploadFileKind(props.item)} ·{' '}
								{formatUploadBytes(props.item.size)}
								{status() === 'error' && props.item.error
									? ` · ${props.item.error}`
									: null}
							</p>
						</div>
						<div {...stylex.attrs(s.actions)}>
							<span {...stylex.attrs(s.status)}>
								<For
									each={['queued', 'uploading', 'success', 'error'] as const}
								>
									{(state) => (
										<span
											data-upload-status-layer={state}
											{...stylex.attrs(s.statusLayer, s[state])}
										>
											{state === 'success' ? (
												<IconCircleCheck {...stylex.attrs(s.glyph16)} />
											) : state === 'error' ? (
												<IconCircleAlert {...stylex.attrs(s.glyph16)} />
											) : state === 'uploading' ? (
												<span data-upload-spinner {...stylex.attrs(s.spinner)}>
													<IconLoaderCircle {...stylex.attrs(s.glyph16)} />
												</span>
											) : (
												<IconFile {...stylex.attrs(s.glyph16)} />
											)}
											<span {...stylex.attrs(s.srOnly)}>
												{
													{
														queued: 'Queued',
														uploading: 'Uploading',
														success: 'Uploaded',
														error: 'Failed',
													}[state]
												}
											</span>
										</span>
									)}
								</For>
							</span>
							<Show when={status() === 'error'}>
								<button
									type="button"
									onClick={() => props.onRetry(props.item)}
									aria-label={`Retry ${props.item.name}`}
									{...attrs('action')}
								>
									<IconRotateCcw {...stylex.attrs(s.glyph14)} />
								</button>
							</Show>
							<button
								type="button"
								onClick={() => props.onRemove(props.item)}
								aria-label={`Remove ${props.item.name}`}
								{...attrs('action')}
							>
								<IconX {...stylex.attrs(s.glyph14)} />
							</button>
						</div>
					</div>
					<Progress
						value={progress()}
						hidden={!showProgress()}
						aria-label={`${props.item.name} upload progress`}
						styles={s.progressRoot}
					>
						<ProgressTrack
							styles={s.progressTrack}
							class={props.classNames?.progress}
						>
							<ProgressIndicator
								data-upload-fill
								styles={success() && s.completeFill}
							/>
						</ProgressTrack>
					</Progress>
				</div>
			</div>
		</li>
	)
}
export function UploadQueue(props: UploadQueueProps) {
	const [internal, setInternal] = createSignal<UploadQueueItem[]>(
		untrack(() => props.defaultValue ?? []),
	)
	const items = () => props.value ?? internal(),
		centered = () => props.variant === 'centered',
		maxReached = () =>
			props.maxFiles !== undefined && items().length >= props.maxFiles,
		disabled = () => Boolean(props.disabled) || maxReached(),
		ids = createMemo(() => items().map((item) => item.id))
	const commit = (next: UploadQueueItem[]) => {
		if (props.value === undefined) setInternal(next)
		props.onValueChange?.(next)
	}
	const add = (incoming: File[]) => {
		if (props.disabled || !incoming.length) return
		const remaining =
			props.maxFiles === undefined
				? incoming.length
				: props.maxFiles - items().length
		if (remaining <= 0) return
		const files = incoming.slice(
				0,
				(props.multiple ?? true) ? remaining : Math.min(1, remaining),
			),
			added = files.map(createUploadQueueItem)
		if (!added.length) return
		commit([...items(), ...added])
		props.onFilesAdded?.(added, files)
	}
	const remove = (item: UploadQueueItem) => {
		commit(items().filter((entry) => entry.id !== item.id))
		props.onRemove?.(item)
	}
	const retry = (item: UploadQueueItem) => {
		const next = {
			...item,
			error: undefined,
			progress: 0,
			status: 'uploading' as const,
		}
		commit(items().map((entry) => (entry.id === item.id ? next : entry)))
		props.onRetry?.(next)
	}
	const list = motion((root: HTMLElement) =>
		attachUploadList(root, { kind: 'queue' }),
	)
	// UI SDK's FileInput takes the files (picker, drop, paste); the queue keeps
	// its own items, so the input's value stays empty and each accepted batch
	// goes to `add`, which applies the queue's limit.
	const files = createFileInputController()
	const look = fileInputStyle()
	const root = () => look.root(s.root)
	const zone = () =>
		look.dropzone(centered() ? s.centered : s.row, dropzoneMarker)
	return (
		<FileInput
			controller={files}
			value={[]}
			onValueChange={(_, details) => add([...details.added])}
			accept={props.accept}
			multiple={props.multiple ?? true}
			disabled={disabled()}
			{...root()}
			class={[root().class, props.class, props.classNames?.root]}
		>
			<FileInputDropzone
				// A press anywhere on the zone opens the picker, as the browse
				// button does.
				onClick={(event) => {
					if (
						!(event.target as Element).closest(
							'[data-slot="file-input-trigger"]',
						)
					)
						files.open()
				}}
				{...zone()}
				class={[zone().class, props.classNames?.dropzone]}
			>
				<DropContent
					centered={centered()}
					maxReached={maxReached()}
					count={items().length}
					maxFiles={props.maxFiles}
					title={props.title}
					description={props.description}
					browseLabel={props.browseLabel}
				/>
			</FileInputDropzone>
			<ul
				ref={list}
				aria-label="Upload queue"
				{...stylex.attrs(s.queue)}
				class={[stylex.attrs(s.queue).class, props.classNames?.queue]}
			>
				<For each={ids()}>
					{(id) => {
						const initial = untrack(() =>
							items().find((item) => item.id === id)!,
						)
						return (
							<FileUploadRow
								item={items().find((item) => item.id === id) ?? initial}
								onRemove={remove}
								onRetry={retry}
								classNames={props.classNames}
							/>
						)
					}}
				</For>
			</ul>
		</FileInput>
	)
}

/** The block's own drop zone content, inside the library's zone look. */
function DropContent(props: {
	centered: boolean
	maxReached: boolean
	count: number
	maxFiles?: number
	title?: string
	description?: string
	browseLabel?: string
}) {
	return (
		<>
			<span
				aria-hidden="true"
				{...stylex.attrs(
					s.uploadIcon,
					props.centered ? s.centeredIcon : s.rowIcon,
				)}
			>
				<IconCloudUpload
					{...stylex.attrs(props.centered ? s.glyph28 : s.glyph24)}
				/>
			</span>
			<span
				{...stylex.attrs(
					s.dropContent,
					props.centered ? s.centeredContent : s.rowContent,
				)}
			>
				<span
					{...stylex.attrs(
						s.dropTitle,
						props.centered ? s.centeredTitle : s.rowTitle,
					)}
				>
					{props.maxReached
						? 'Upload limit reached'
						: (props.title ?? 'Drop files here')}
				</span>
				<span
					{...stylex.attrs(
						s.dropDescription,
						props.centered ? s.centeredDescription : s.rowDescription,
					)}
				>
					{props.maxReached
						? `${props.count} of ${props.maxFiles} files added`
						: (props.description ?? 'Add files to the upload queue')}
				</span>
			</span>
			<FileInputTrigger
				{...stylex.attrs(
					s.browse,
					props.centered ? s.centeredBrowse : s.rowBrowse,
				)}
			>
				{props.browseLabel ?? 'Browse'}
			</FileInputTrigger>
		</>
	)
}
