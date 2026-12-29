import { createSignal } from 'solid-js'

import {
	AttachmentUpload,
	type AttachmentUploadItem,
} from '~/patterns/blocks/attachment-upload'

const initial: AttachmentUploadItem[] = [
	{
		id: 'flowers',
		name: 'orange-flowers.jpg',
		kind: 'image',
		size: 9800000,
		previewUrl:
			'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=1200&q=85',
	},
	{
		id: 'docs',
		name: 'ui.celados.com',
		kind: 'link',
		href: 'https://ui.celados.com',
	},
	{
		id: 'voice-note',
		name: 'launch-note.m4a',
		kind: 'audio',
		currentTime: 12,
		duration: 48,
	},
]

export default function AttachmentUploadBasic() {
	const [items, setItems] = createSignal(initial)
	const [playing, setPlaying] = createSignal<string>()
	return (
		<AttachmentUpload
			value={items()}
			onValueChange={setItems}
			playingId={playing()}
			onAudioToggle={(item) =>
				setPlaying((id) => (id === item.id ? undefined : item.id))
			}
		/>
	)
}
