import { Markdown } from '@celados/glaze/markdown'
import { button } from '@celados/glaze/stylex/button'
import { createSignal } from 'solid-js'

const text = `I could not find the answer in the docs. I can hand you to a person:

\`\`\`island-escalate
{"id": "escalate-1", "label": "Talk to support"}
\`\`\`

They usually reply within one working day.`

export default function MarkdownIslands() {
	return (
		<div style={{ width: '100%' }}>
			<Markdown
				text={text}
				islands={{
					escalate: {
						fallback: 'Talk to support',
						render: (data) => {
							const [count, setCount] = createSignal(0)
							return (
								<button
									type="button"
									onClick={() => setCount((n) => n + 1)}
									{...button({ size: 'compact' })}
								>
									{`${String(data().label)} · ${count()}`}
								</button>
							)
						},
					},
				}}
			/>
		</div>
	)
}
