import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { Field, FieldLabel } from '../../src/components/field'
import {
	createFileInputController,
	FileInput,
	type FileRejection,
} from '../../src/components/file-input'
import { size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { DemoColumn } from '../previews/demo-column'
import { Readout } from './input-story'

// File Input on UI SDK (docs/ui-sdk-migration/components/file-input.md): each
// case is one of UI SDK's documented states with Glaze's look. The e2e is
// tests/storybook/file-input.spec.ts and tests/conformance/file-input.contract.ts.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
	row: { display: 'flex', alignItems: 'center', gap: size.gap },
})

/** A file made in the page, for stories that start with files. */
export const sample = (name: string, bytes: number, type: string) =>
	new File([new Uint8Array(bytes)], name, { type })

const names = (files: readonly File[]) =>
	files.map((file) => file.name).join(', ') || 'none'

/** Several files: the zone, then a row per file; the names and the reason. */
export function FileInputDefault() {
	const [files, setFiles] = createSignal<File[]>([])
	const [reason, setReason] = createSignal('none')
	return (
		<DemoColumn width={400}>
			<div {...stylex.attrs(s.column)}>
				<FileInput
					multiple
					hint="Or paste them from your clipboard."
					value={files()}
					onValueChange={(next, details) => {
						setFiles(next)
						setReason(details.reason)
					}}
				/>
				<Readout name="files">{names(files())}</Readout>
				<Readout name="reason">{reason()}</Readout>
			</div>
		</DemoColumn>
	)
}

/** Starting with files: a row per file with its type's glyph and size. */
export function FileInputWithFiles() {
	return (
		<DemoColumn width={400}>
			<FileInput
				multiple
				defaultValue={[
					sample('quarterly-report.pdf', 248_000, 'application/pdf'),
					sample('team-photo.jpg', 1_820_000, 'image/jpeg'),
					sample('notes.txt', 1_200, 'text/plain'),
					sample(
						'archive-with-a-very-long-name-that-truncates.zip',
						9_400_000,
						'application/zip',
					),
				]}
			/>
		</DemoColumn>
	)
}

/** `accept`, `maxSize` and `maxFiles`: refused files reach `onReject`. */
export function FileInputLimits() {
	const [rejected, setRejected] = createSignal('none')
	return (
		<DemoColumn width={400}>
			<div {...stylex.attrs(s.column)}>
				<FileInput
					multiple
					accept="image/*"
					maxSize={1_000_000}
					maxFiles={2}
					heading="Drop up to 2 images"
					hint="PNG, JPG or GIF, up to 1 MB each."
					onReject={(files: FileRejection[]) =>
						setRejected(
							files
								.map((r) => `${r.file.name}: ${r.reasons.join(' ')}`)
								.join('; '),
						)
					}
				/>
				<Readout name="rejected">{rejected()}</Readout>
			</div>
		</DemoColumn>
	)
}

/** One file: a new one replaces it. */
export function FileInputSingle() {
	const [files, setFiles] = createSignal<File[]>([])
	return (
		<DemoColumn width={400}>
			<div {...stylex.attrs(s.column)}>
				<FileInput
					heading="Drop your résumé"
					triggerLabel="Choose file"
					listLabel="Résumé"
					value={files()}
					onValueChange={(next) => setFiles(next)}
				/>
				<Readout name="files">{names(files())}</Readout>
			</div>
		</DemoColumn>
	)
}

/** Disabled: dimmed, no drops, the browse button out of reach. */
export function FileInputDisabled() {
	return (
		<DemoColumn width={400}>
			<FileInput
				multiple
				disabled
				defaultValue={[sample('locked.pdf', 52_000, 'application/pdf')]}
			/>
		</DemoColumn>
	)
}

/** In a Field and a form: the files submit under the name; Reset clears. */
export function FileInputForm() {
	const [submitted, setSubmitted] = createSignal('none')
	return (
		<DemoColumn width={400}>
			<form
				{...stylex.attrs(s.column)}
				onSubmit={(event) => {
					event.preventDefault()
					setSubmitted(
						[...new FormData(event.currentTarget)]
							.map(
								([name, value]) =>
									`${name}=${value instanceof File ? value.name : value}`,
							)
							.join('&') || 'nothing',
					)
				}}
			>
				<Field>
					<FieldLabel>Attachments</FieldLabel>
					<FileInput multiple name="attachments" required />
				</Field>
				<div {...stylex.attrs(s.row)}>
					<button type="submit" {...button({ variant: 'primary' })}>
						Send
					</button>
					<button type="reset" {...button({ variant: 'secondary' })}>
						Reset
					</button>
				</div>
				<Readout name="submitted" label="Submitted">
					{submitted()}
				</Readout>
			</form>
		</DemoColumn>
	)
}

/** A controller adds and clears files from outside. */
export function FileInputController() {
	const files = createFileInputController()
	const [value, setValue] = createSignal<File[]>([])
	return (
		<DemoColumn width={400}>
			<div {...stylex.attrs(s.column)}>
				<div {...stylex.attrs(s.row)}>
					<button
						type="button"
						{...button({ variant: 'secondary' })}
						onClick={() =>
							files.addFiles([sample('added.csv', 3_400, 'text/csv')])
						}
					>
						Add a CSV
					</button>
					<button
						type="button"
						{...button({ variant: 'secondary' })}
						onClick={() => files.clear()}
					>
						Clear all
					</button>
				</div>
				<FileInput
					multiple
					controller={files}
					value={value()}
					onValueChange={(next) => setValue(next)}
				/>
				<Readout name="files">{names(value())}</Readout>
			</div>
		</DemoColumn>
	)
}
