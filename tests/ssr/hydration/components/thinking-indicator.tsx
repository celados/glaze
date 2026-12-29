import { createSignal } from 'solid-js'

import type { SizeName } from '../../../../src/styles/theme-names'

import { ThinkingIndicator } from '../../../../src/components/thinking-indicator'

export const claim = '[data-testid="thinking-indicators"] [role="status"]'

export function Fixture() {
	const [compact, setCompact] = createSignal(false)
	const size = (): SizeName => 'compact'
	const words = () => ['Planning', 'Building'] as const
	return (
		<section data-testid="thinking-indicators">
			<ThinkingIndicator
				data-testid="thinking-conditional"
				size={compact() ? size() : undefined}
				words={compact() ? words() : ['Thinking', 'Refining']}
				showIcon={!compact()}
				interval={4000}
			/>
			<ThinkingIndicator words={['Analyzing']} showIcon={false} />
			<button type="button" onClick={() => setCompact(true)}>
				Compact thinking
			</button>
		</section>
	)
}
