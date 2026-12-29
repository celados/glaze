import { ChatMessage } from '@celados/glaze/chat-message'
import { InputMessage } from '@celados/glaze/input-message'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onSettled } from 'solid-js'

const s = stylex.create({
	demo: {
		display: 'flex',
		flexDirection: 'column',
		justifyContent: 'flex-end',
		gap: 12,
		width: '100%',
	},
	transcript: { display: 'flex', flexDirection: 'column', gap: 8 },
})

// Demo files, made in the browser: a picture and a receipt.
const photo = () =>
	new File(
		[
			`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#c7d2fe"/><stop offset="1" stop-color="#fbcfe8"/></linearGradient></defs><rect width="640" height="480" fill="url(#g)"/><circle cx="320" cy="240" r="96" fill="#fff" fill-opacity=".6"/></svg>`,
		],
		'photo.svg',
		{ type: 'image/svg+xml' },
	)
const receipt = () =>
	new File(['%PDF-1.4\n%%EOF\n'], 'Receipt-2581-4039-8265.pdf', {
		type: 'application/pdf',
	})

type Sent = { text: string; files: File[] }

export default function InputMessageAttachments() {
	const [files, setFiles] = createSignal<File[]>([])
	const [sent, setSent] = createSignal<Sent[]>([])
	// A composer that already holds an image and a PDF.
	onSettled(() => {
		setFiles([photo(), receipt()])
	})
	return (
		<div {...stylex.attrs(s.demo)}>
			<div {...stylex.attrs(s.transcript)}>
				<For each={sent()}>
					{(message) => (
						<ChatMessage from="user" files={message.files}>
							{message.text}
						</ChatMessage>
					)}
				</For>
			</div>
			<InputMessage
				files={files()}
				onFilesChange={(next) => setFiles(next)}
				onSend={(message) => {
					if (!message.text && message.files.length === 0) return
					setSent((list) => [
						...list,
						{ text: message.text, files: message.files },
					])
					setFiles([])
				}}
			/>
		</div>
	)
}
