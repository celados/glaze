import * as stylex from '@stylexjs/stylex'

import { CodeBlock } from '~/patterns/agents/code-block'

const s = stylex.create({
	column: { display: 'grid', width: '100%', maxWidth: 560, gap: 16 },
})

const source = `import { CodeBlock } from '~/patterns/agents/code-block'

export function Answer(props: { code: string }) {
  return <CodeBlock code={props.code} filename="answer.tsx" />
}
`

export default function CodeBlockBasic() {
	return (
		<div {...stylex.attrs(s.column)}>
			<CodeBlock code={source} filename="answer.tsx" lineNumbers />
			<CodeBlock
				code={Array.from({ length: 40 }, (_, i) => `step ${i + 1}: ok`).join(
					'\n',
				)}
				filename="build.log"
				maxHeight={160}
			/>
		</div>
	)
}
