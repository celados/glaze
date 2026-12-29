import { Markdown } from '@celados/glaze/markdown'
import { button } from '@celados/glaze/stylex/button'
import { createSignal, onSettled } from 'solid-js'

const reply = `## Exporting a board

Open **Share → Export** in the top-right corner and pick \`PDF\`. Every layer is kept, *except hidden ones*.

If the export button is grey, it is usually one of these:

1. Your role on the board is **Viewer**
2. The board has more than 200 frames (the free plan's limit)
3. The browser blocked the download

| Plan | Frames | Formats |
| --- | --- | --- |
| Free | 200 | PNG, PDF |
| Pro | Unlimited | PNG, PDF, SVG |

\`\`\`ts
const pdf = await board.export({ format: 'pdf', frames: 'all' })
\`\`\`

> Large exports can take a minute or two. Keep the page open.`

export default function MarkdownStreaming() {
	const [length, setLength] = createSignal(0)
	let timer: ReturnType<typeof setInterval> | undefined
	const replay = () => {
		clearInterval(timer)
		setLength(0)
		timer = setInterval(() => {
			setLength((n) => Math.min(reply.length, n + 3))
		}, 24)
	}
	onSettled(() => {
		replay()
		return () => clearInterval(timer)
	})
	return (
		<div
			style={{
				display: 'grid',
				gap: '16px',
				width: '100%',
				'align-self': 'flex-start',
			}}
		>
			<div>
				<button
					type="button"
					onClick={replay}
					{...button({ variant: 'secondary', size: 'compact' })}
				>
					Replay
				</button>
			</div>
			<Markdown
				text={reply.slice(0, length())}
				streaming={length() < reply.length}
				animated
				caret="block"
			/>
		</div>
	)
}
