import {
	Accordion,
	AccordionHeader,
	AccordionItem,
	AccordionPanel,
	AccordionTrigger,
} from '@celados/glaze/accordion'
import { Markdown } from '@celados/glaze/markdown'
import { colors, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createMemo, Errored, For, Loading } from 'solid-js'

import type { PatternFile, PatternSource } from '../content/types'

import { CodeBlock } from '../../../patterns/agents/code-block'
import { fetchCode } from '../lib/code'
import { copyInstructions } from '../lib/markdown'

const s = stylex.create({
	files: { display: 'flex', flexDirection: 'column', gap: 12 },
	pending: {
		margin: 0,
		paddingBlock: 12,
		color: colors.mutedForeground,
		fontSize: typography.fontSize3,
	},
})

/** One file's highlighted code, loaded when its row first opens. */
function FileCode(props: { file: PatternFile }) {
	const code$ = createMemo(async () => {
		const { source, href } = (await props.file.load()).default
		return { source, html: await fetchCode(href) }
	})
	return (
		<Errored
			fallback={(error) => (
				<p {...stylex.props(s.pending)}>{String(error())}</p>
			)}
		>
			<Loading fallback={<p {...stylex.props(s.pending)}>Loading…</p>}>
				<CodeBlock
					code={code$().source}
					html={code$().html}
					filename={`patterns/${props.file.path}`}
					maxHeight={480}
				/>
			</Loading>
		</Errored>
	)
}

/**
 * A pattern's copy-in source: where the files go and what they import, then
 * every file as a row that opens onto its code.
 */
export function PatternSourceView(props: { source: PatternSource }) {
	return (
		<div {...stylex.props(s.files)}>
			<Markdown text={copyInstructions(props.source)} />
			<Accordion multiple>
				<For each={props.source.files}>
					{(file) => (
						<AccordionItem value={file.path}>
							<AccordionHeader>
								<AccordionTrigger
									label={`${file.path} · ${file.lines} lines`}
								/>
							</AccordionHeader>
							<AccordionPanel>
								<FileCode file={file} />
							</AccordionPanel>
						</AccordionItem>
					)}
				</For>
			</Accordion>
		</div>
	)
}
