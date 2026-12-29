import { createSignal, onCleanup } from 'solid-js'

import {
	UploadQueue,
	type UploadQueueItem,
} from '~/patterns/blocks/upload-queue'

const initial: UploadQueueItem[] = [
	{
		id: 'brand-assets',
		name: 'brand-assets.zip',
		size: 18400000,
		type: 'application/zip',
		progress: 100,
		status: 'success',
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

export default function UploadQueueBasic() {
	const [items, setItems] = createSignal(initial)
	const timers = new Map<string, ReturnType<typeof setInterval>>()
	const stop = (id: string) => {
		clearInterval(timers.get(id))
		timers.delete(id)
	}
	// A stand-in upload: fills the bar, then marks the item uploaded.
	const start = (id: string) => {
		stop(id)
		timers.set(
			id,
			setInterval(() => {
				setItems((current) =>
					current.map((item) => {
						if (item.id !== id) return item
						const progress = Math.min(100, (item.progress ?? 0) + 12)
						if (progress >= 100) stop(id)
						return {
							...item,
							progress,
							status: progress >= 100 ? 'success' : 'uploading',
						}
					}),
				)
			}, 400),
		)
	}
	onCleanup(() => timers.forEach((timer) => clearInterval(timer)))
	return (
		<UploadQueue
			value={items()}
			onValueChange={setItems}
			onFilesAdded={(added) => added.forEach((item) => start(item.id))}
			onRetry={(item) => start(item.id)}
			onRemove={(item) => stop(item.id)}
			maxFiles={5}
			variant="centered"
			description="PDF, images, video or zipped assets"
		/>
	)
}
