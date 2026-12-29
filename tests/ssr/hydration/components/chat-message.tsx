import { createSignal } from 'solid-js'

import type { SizeName } from '../../../../src/styles/theme-names'

import { ChatMessage } from '../../../../src/components/chat-message'

export const claim = '[data-testid="chat-messages"] > div'

export function Fixture() {
	const [compact, setCompact] = createSignal(false)
	const [role, setRole] = createSignal<'user' | 'assistant'>('user')
	const size = (): SizeName => 'compact'
	const sender = (): 'user' | 'assistant' => role()
	return (
		<section data-testid="chat-messages">
			<ChatMessage
				data-testid="chat-conditional"
				from={compact() ? 'assistant' : sender()}
				size={compact() ? size() : undefined}
				entrance={false}
				time="Wednesday 6:08 PM"
				actions={<button type="button">Copy</button>}
				files={[
					{
						url: 'https://example.com/spec.pdf',
						mediaType: 'application/pdf',
						filename: 'spec.pdf',
					},
				]}
			>
				Summarize the release notes.
			</ChatMessage>
			<ChatMessage from="assistant" entrance={false}>
				Here is the summary.
			</ChatMessage>
			<button
				type="button"
				onClick={() => {
					setCompact(true)
					setRole('assistant')
				}}
			>
				Compact chat
			</button>
		</section>
	)
}
