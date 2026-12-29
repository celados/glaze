import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onCleanup } from 'solid-js'

import {
	UploadQueue,
	type UploadQueueItem,
	type UploadQueueVariant,
} from '../../../patterns/blocks/upload-queue'
import { IconRotateCcw } from '../../../src/components/icons'
import { colors } from '../../../src/styles/tokens.stylex'
import { previewStory } from '../../previews/preview-story'

const canHover = '@media (hover: hover) and (pointer: fine)'

const s = stylex.create({
	uploadStage: {
		display: 'flex',
		minHeight: 480,
		width: '100%',
		alignItems: 'center',
		justifyContent: 'center',
	},
	card: {
		width: '100%',
		maxWidth: 384,
		borderRadius: 32,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		backgroundColor: colors.background,
		padding: 12,
		boxShadow: '0 25px 50px -12px rgb(0 0 0 / .25)',
	},
	uploadCard: { maxWidth: 448, boxShadow: 'none' },
	header: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
		marginBottom: 12,
		paddingInline: 4,
	},
	title: {
		margin: 0,
		fontSize: 14,
		lineHeight: '20px',
		fontWeight: 600,
		color: colors.foreground,
	},
	subtitle: {
		margin: 0,
		fontSize: 12,
		lineHeight: '16px',
		color: colors.mutedForeground,
	},
	smallIcon: { width: 14, height: 14 },
	controls: { display: 'flex', alignItems: 'center', gap: 6 },
	variants: {
		display: 'flex',
		borderRadius: 9999,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		backgroundColor: colors.muted,
		padding: 4,
	},
	variant: {
		height: 28,
		borderRadius: 9999,
		paddingInline: 12,
		fontSize: 12,
		lineHeight: '16px',
		fontWeight: 500,
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		transition: 'background-color 150ms, color 150ms, transform 150ms',
		transform: { default: null, ':active': 'scale(.95)' },
	},
	selected: { backgroundColor: colors.background, color: colors.foreground },
	resetQueue: {
		display: 'grid',
		width: 36,
		height: 36,
		placeItems: 'center',
		borderRadius: 9999,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		transition: 'color 150ms',
		transform: { default: null, ':active': 'scale(.95)' },
	},
})

const initialUploads: UploadQueueItem[] = [
	{
		id: 'brand-assets',
		name: 'brand-assets.zip',
		size: 18400000,
		type: 'application/zip',
		progress: 100,
		status: 'success',
	},
	{
		id: 'release-video',
		name: 'release-cut.mov',
		size: 84200000,
		type: 'video/quicktime',
		progress: 58,
		status: 'uploading',
	},
	{
		id: 'contracts',
		name: 'vendor-contract.pdf',
		size: 2800000,
		type: 'application/pdf',
		progress: 32,
		status: 'error',
		error: 'Connection lost',
	},
]
function FileUploadPreview() {
	const [items, setItems] = createSignal(initialUploads),
		[variant, setVariant] = createSignal<UploadQueueVariant>('centered'),
		timers = new Map<string, ReturnType<typeof setInterval>>()
	const stop = (id: string) => {
		const timer = timers.get(id)
		if (timer !== undefined) {
			clearInterval(timer)
			timers.delete(id)
		}
	}
	const start = (id: string) => {
		stop(id)
		timers.set(
			id,
			setInterval(
				() =>
					setItems((current) => {
						const target = current.find((item) => item.id === id)
						if (target?.status !== 'uploading') {
							stop(id)
							return current
						}
						const progress = Math.min(
							100,
							(target.progress ?? 0) + 7 + Math.random() * 12,
						)
						if (progress >= 100) stop(id)
						return current.map((item) =>
							item.id === id
								? {
										...item,
										progress,
										status: progress >= 100 ? 'success' : 'uploading',
									}
								: item,
						)
					}),
				520,
			),
		)
	}
	start('release-video')
	onCleanup(() => {
		for (const timer of timers.values()) clearInterval(timer)
		timers.clear()
	})
	return (
		<div {...stylex.props(s.uploadStage)}>
			<div {...stylex.props(s.card, s.uploadCard)}>
				<div {...stylex.props(s.header)}>
					<div>
						<p {...stylex.props(s.title)}>Upload package</p>
						<p {...stylex.props(s.subtitle)}>
							{items().filter((item) => item.status === 'success').length} of{' '}
							{items().length} files ready
						</p>
					</div>
					<div {...stylex.props(s.controls)}>
						<div {...stylex.props(s.variants)}>
							<For
								each={
									[
										{ id: 'centered', label: 'Centered' },
										{ id: 'default', label: 'Row' },
									] as const
								}
							>
								{(entry) => (
									<button
										type="button"
										onClick={() => setVariant(entry.id)}
										data-selected={entry.id === variant()}
										{...stylex.props(
											s.variant,
											entry.id === variant() && s.selected,
										)}
									>
										{entry.label}
									</button>
								)}
							</For>
						</div>
						<button
							type="button"
							aria-label="Reset upload queue"
							onClick={() => {
								for (const item of items()) stop(item.id)
								setItems(initialUploads)
								start('release-video')
							}}
							{...stylex.props(s.resetQueue)}
						>
							<IconRotateCcw {...stylex.props(s.smallIcon)} />
						</button>
					</div>
				</div>
				<UploadQueue
					value={items()}
					variant={variant()}
					onValueChange={setItems}
					onFilesAdded={(added) => added.forEach((item) => start(item.id))}
					onRetry={(item) => start(item.id)}
					onRemove={(item) => stop(item.id)}
					maxFiles={5}
					title={
						variant() === 'centered'
							? 'Drop files to upload'
							: 'Drop release files'
					}
					description="PDF, images, video or zipped assets"
				/>
			</div>
		</div>
	)
}

const meta = { title: 'Patterns/Blocks/Upload Queue' } satisfies Meta

export default meta

/** A controlled upload queue with status and retry controls. */
export const Default = previewStory(() => <FileUploadPreview />)
