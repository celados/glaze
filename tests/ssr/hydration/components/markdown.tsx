import { Markdown } from '../../../../src/components/markdown'

export const claim = '[data-testid="markdown-fixture"]'

export function Fixture() {
	return (
		<Markdown
			data-testid="markdown-fixture"
			text={'## Fixture reply\n\nA **finished** answer.'}
		/>
	)
}
