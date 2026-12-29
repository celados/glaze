import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { type StyleArg } from '@celados/glaze/stylex/compose'
import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal, type Accessor, For, Show } from 'solid-js'

import { agentStyles as s } from './agents-styles'

// Derived from beUI components/agents (the shared code surface of file-diff,
// tool-result and tool-approval); see docs/provenance.md.

export type AgentCodeLanguage =
	| 'bash'
	| 'diff'
	| 'json'
	| 'text'
	| 'tsx'
	| 'typescript'

/**
 * One styled run; `color` is a `light-dark()` pair of the GitHub high-contrast
 * themes.
 */
export type AgentCodeToken = {
	content: string
	offset: number
	color?: string
}

export type AgentCodeTokenLines = AgentCodeToken[][]

type Tokenize = (
	code: string,
	language: AgentCodeLanguage,
) => AgentCodeTokenLines

let tokenizer: Promise<Tokenize> | undefined
const tokenCache = new Map<string, AgentCodeTokenLines>()

// @pierre/highlights instantiates its WebAssembly at import, so it loads on first use.
function getTokenizer() {
	return (tokenizer ??= Promise.all([
		import('@pierre/highlights'),
		import('@pierre/highlights/themes/github-light-high-contrast'),
		import('@pierre/highlights/themes/github-dark-high-contrast'),
	]).then(
		([{ codeToTokens }, light, dark]): Tokenize =>
			(code, language) =>
				codeToTokens(code, {
					lang: language,
					themes: { light: light.default, dark: dark.default },
					defaultColor: 'light-dark()',
				}).tokens.map((line) =>
					line.map((token) => ({
						content: token.content,
						offset: token.offset,
						color: token.htmlStyle?.color,
					})),
				),
	))
}

/**
 * Highlighted tokens of `code`, one array per line, or `null` while the
 * highlighter loads (and when it cannot): render the plain line then.
 */
export function useAgentCodeTokens(
	code: Accessor<string>,
	language: Accessor<AgentCodeLanguage>,
) {
	const [tokens, setTokens] = createSignal<AgentCodeTokenLines | null>(null)
	createEffect(
		() => ({ code: code(), language: language() }),
		(current) => {
			const key = `${current.language}\u0000${current.code}`
			const cached = tokenCache.get(key)
			// Clear stale tokens immediately: a stream may replace or shorten its content.
			setTokens(cached ?? null)
			if (cached) return
			let cancelled = false
			void getTokenizer()
				.then((tokenize) => {
					if (cancelled) return
					const next = tokenize(current.code, current.language)
					// Streaming inputs otherwise retain every intermediate document forever.
					if (tokenCache.size >= 64)
						tokenCache.delete(tokenCache.keys().next().value!)
					tokenCache.set(key, next)
					setTokens(next)
				})
				.catch(() => {
					// Plain code stays usable when the optional highlighter cannot load.
					if (!cancelled) setTokens(null)
					tokenizer = undefined
				})
			return () => {
				cancelled = true
			}
		},
	)
	return tokens
}

/** One line: its highlighted runs, or the plain text until they arrive. */
export function AgentCodeLine(props: {
	code: string
	tokens?: AgentCodeToken[]
	class?: string
}) {
	return (
		<span class={props.class}>
			<For each={props.tokens}>
				{(token) => (
					<span style={{ color: token.color ?? 'currentColor' }}>
						{token.content}
					</span>
				)}
			</For>
			<Show when={!props.tokens}>{props.code}</Show>
		</span>
	)
}

/**
 * A highlighted code run for agent surfaces (a command, a JSON response). It
 * keeps its lines unwrapped and scrolls sideways in Glaze's ScrollArea; a
 * style that sets `whiteSpace: 'pre-wrap'` wraps it instead.
 */
export function AgentCode(props: {
	code: string
	language?: AgentCodeLanguage
	class?: string
	/** Styles of the `<pre>`, after its own. */
	styles?: StyleArg
}) {
	const tokens = useAgentCodeTokens(
		() => props.code,
		() => props.language ?? 'bash',
	)
	const lines = () => props.code.split('\n')
	const pre = () => stylex.props(s.agentCodePre, props.styles)
	return (
		<ScrollArea>
			<ScrollAreaViewport styles={s.agentCodeViewport}>
				<ScrollAreaContent>
					<pre class={[pre().class, props.class]} style={pre().style}>
						<code>
							<For each={lines()} keyed={false}>
								{(line, index) => (
									<>
										<AgentCodeLine code={line()} tokens={tokens()?.[index]} />
										<Show when={index < lines().length - 1}>{'\n'}</Show>
									</>
								)}
							</For>
						</code>
					</pre>
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar orientation="horizontal" />
		</ScrollArea>
	)
}
