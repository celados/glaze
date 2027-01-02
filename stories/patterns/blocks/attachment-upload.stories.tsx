import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal, onCleanup } from 'solid-js'

import {
	AttachmentUpload,
	type AttachmentUploadItem,
} from '../../../patterns/blocks/attachment-upload'
import { Readout } from '../../fluid/input-story'
import { previewStory } from '../../previews/preview-story'

const s = stylex.create({
	attachment: {
		width: '100%',
		maxWidth: 672,
		paddingInline: { default: 12, '@media (min-width: 640px)': 24 },
		paddingBlock: 24,
	},
})

const initialAttachments: AttachmentUploadItem[] = [
	{
		id: 'brief',
		name: 'launch-brief.pdf',
		kind: 'file',
		size: 32400000,
		href: 'data:application/pdf,beUI%20launch%20brief',
		status: 'failed',
		error: 'Upload failed',
	},
	{
		id: 'flowers',
		name: 'orange-flowers.jpg',
		kind: 'image',
		size: 9800000,
		previewUrl:
			'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=1200&q=85',
	},
	{
		id: 'voice-note',
		name: 'launch-note.m4a',
		kind: 'audio',
		currentTime: 12,
		duration: 48,
	},
]
function AttachmentUploadPreview() {
	const [items, setItems] = createSignal(initialAttachments),
		[playing, setPlaying] = createSignal<string | undefined>((prev) => {
			const list = items()
			if (!prev) return undefined
			const item = list.find((entry) => entry.id === prev)
			return item?.duration && (item.currentTime ?? 0) >= item.duration
				? undefined
				: prev
		}),
		timers = new Set<ReturnType<typeof setTimeout>>()
	const later = (fn: () => void, ms: number) => {
		const timer = setTimeout(() => {
			timers.delete(timer)
			fn()
		}, ms)
		timers.add(timer)
	}
	createEffect(playing, (id) => {
		if (!id) return
		const timer = setInterval(
			() =>
				setItems((current) =>
					current.map((item) =>
						item.id === id && item.duration
							? {
									...item,
									currentTime: Math.min(
										item.duration,
										(item.currentTime ?? 0) + 1,
									),
								}
							: item,
					),
				),
			1000,
		)
		return () => clearInterval(timer)
	})
	onCleanup(() => {
		for (const timer of timers) clearTimeout(timer)
	})
	return (
		<div {...stylex.props(s.attachment)}>
			<AttachmentUpload
				value={items()}
				onValueChange={setItems}
				onRetry={(retry) => {
					setItems((current) =>
						current.map((item) =>
							item.id === retry.id
								? { ...item, status: 'uploading', error: undefined }
								: item,
						),
					)
					later(
						() =>
							setItems((current) =>
								current.map((item) =>
									item.id === retry.id ? { ...item, status: 'complete' } : item,
								),
							),
						900,
					)
					later(
						() =>
							setItems((current) =>
								current.map((item) =>
									item.id === retry.id ? { ...item, status: 'idle' } : item,
								),
							),
						1900,
					)
				}}
				playingId={playing()}
				onAudioToggle={(item) =>
					setPlaying((current) => (current === item.id ? undefined : item.id))
				}
				attachmentsLabel="Attachments:"
			/>
		</div>
	)
}

// A tiny size limit and a switch that refuses every proposed list, so the
// rejection reasons and the controlled-value contract can be driven.
function AttachmentValidationPreview() {
	const [items, setItems] = createSignal<AttachmentUploadItem[]>([]),
		[rejected, setRejected] = createSignal(''),
		[locked, setLocked] = createSignal(false)
	return (
		<div {...stylex.props(s.attachment)}>
			<button
				type="button"
				aria-pressed={locked() ? 'true' : 'false'}
				onClick={() => setLocked((current) => !current)}
			>
				Reject attachment proposals
			</button>
			<AttachmentUpload
				value={items()}
				onValueChange={(next) => {
					if (!locked()) setItems(next)
				}}
				maxFiles={5}
				maxFileSize={1024}
				onFilesRejected={(_, reason) => setRejected(reason)}
			/>
			<Readout name="rejected">{rejected()}</Readout>
		</div>
	)
}

const meta = { title: 'Patterns/Blocks/Attachment Upload' } satisfies Meta

export default meta

/** Attachment previews and a controlled upload queue. */
export const Default = previewStory(() => <AttachmentUploadPreview />)

/**
 * A 1 KB size limit reports why files are rejected; a controlled parent can
 * refuse a proposal.
 */
export const Validation = previewStory(() => <AttachmentValidationPreview />)
