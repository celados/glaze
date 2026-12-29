import * as Sdk from '@ui-sdk/solid/file-input'
import { omit, Show, type ComponentProps } from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { FileInputStyleOptions } from '../stylex/file-input'

import { withStyleX } from '../stylex/compose'
import { fileInputStyle } from '../stylex/file-input'
import {
	IconCloudUpload,
	IconFile,
	IconFileImage,
	IconFileText,
	IconX,
} from './icons'

// File Input on UI SDK (docs/ui-sdk-migration/components/file-input.md): UI
// SDK's root and model verbatim (`node_modules/@ui-sdk/solid/docs/components/
// file-input.md`). UI SDK owns the files (picked, dropped, pasted), the checks
// (`accept`, sizes, `maxFiles`, `validate`) and rejections, the drag state,
// the list's keys (one tab stop, Delete removes), the remove buttons' names,
// the announcements and the form input; Glaze renders the zone and the rows
// and draws them. Built from public layers only: `primitives/file-input` and
// `stylex/file-input`.

type FileInputOwn = {
	/** Pins the zone and the rows to one density step; omitted, the size theme. */
	size?: FileInputStyleOptions['size']
	/** The zone's heading. Default "Drag and drop files here". */
	heading?: string
	/** A muted line under the heading (the accepted types, a size limit). */
	hint?: string
	/** The browse button's label. Default "Browse files". */
	triggerLabel?: string
	/** The file list's name. Default "Files". */
	listLabel?: string
	/** StyleX overrides for the root, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `FileInput` props verbatim (docs: `@ui-sdk/solid`
 * `components/file-input.md`): `value`, `defaultValue`, `onValueChange(files,
 * details)`, `onReject(rejected, details)`, `accept`, `multiple`, `maxFiles`,
 * `maxSize`, `minSize`, `validate`, `directory`, `capture`, `name`, `form`,
 * `required`, `disabled`, `announcement`, `controller`, `debug`, `render` and
 * the `<div>`'s attributes. `children` is withheld: Glaze renders the zone and
 * a row per file; another structure (image previews, an attachment composer, a
 * page-wide drop) uses `@ui-sdk/solid/file-input` with
 * `stylex/file-input`.
 */
export type FileInputProps = Omit<
	ComponentProps<typeof Sdk.FileInput>,
	keyof FileInputOwn | 'children'
> &
	FileInputOwn

const own = [
	'size',
	'heading',
	'hint',
	'triggerLabel',
	'listLabel',
	'styles',
] as const

/** A glyph for the file's type. */
const glyphFor = (file: File) =>
	file.type.startsWith('image/')
		? IconFileImage
		: file.type.startsWith('text/') || file.type === 'application/pdf'
			? IconFileText
			: IconFile

/**
 * A drop zone with a browse button, and a row per file under it (its name, size
 * and a remove button). Files can be dropped on the zone or pasted while focus
 * is inside it.
 */
export function FileInput(props: FileInputProps) {
	const rest = omit(props, ...own, 'class', 'style')
	const look = () => fileInputStyle({ size: props.size })
	return (
		<Sdk.FileInput
			{...rest}
			{...withStyleX(() => look().root(props.styles), props)}
		>
			<Sdk.FileInputDropzone {...look().dropzone()}>
				<IconCloudUpload aria-hidden="true" {...look().glyph()} />
				<span {...look().title()}>
					{props.heading ?? 'Drag and drop files here'}
				</span>
				<Show when={props.hint}>
					<span {...look().hint()}>{props.hint}</span>
				</Show>
				<Sdk.FileInputTrigger {...look().trigger()}>
					{props.triggerLabel ?? 'Browse files'}
				</Sdk.FileInputTrigger>
			</Sdk.FileInputDropzone>
			<Sdk.FileInputList
				aria-label={props.listLabel ?? 'Files'}
				{...look().list()}
			>
				<Sdk.FileInputItem {...look().item()}>
					{(state: Sdk.FileInputItemState) => {
						const Glyph = glyphFor(state.file)
						return (
							<>
								<Glyph aria-hidden="true" {...look().itemGlyph()} />
								<span {...look().name()}>{state.file.name}</span>
								<span {...look().fileSize()}>
									{Sdk.formatFileSize(state.file.size)}
								</span>
								<Sdk.FileInputItemRemove {...look().remove()}>
									<IconX aria-hidden="true" {...look().removeIcon()} />
								</Sdk.FileInputItemRemove>
							</>
						)
					}}
				</Sdk.FileInputItem>
			</Sdk.FileInputList>
		</Sdk.FileInput>
	)
}

export {
	createFileInputController,
	formatFileSize,
	type FileInputChange,
	type FileInputController,
	type FileInputState,
	type FileInputValueChangeDetails,
	type FileInputValueChangeReason,
	type FileRejection,
} from '@ui-sdk/solid/file-input'
