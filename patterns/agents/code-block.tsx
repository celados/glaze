import type { JSX } from '@solidjs/web'

import { IconCheck, IconCopy, IconX } from '@celados/glaze/icons'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { toSolid, type StyleArg } from '@celados/glaze/stylex/compose'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, omit, onCleanup, Show } from 'solid-js'

import { codeBlockStyles as s } from './code-block-styles'

export type CodeBlockProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'children' | 'title'
> & {
	/** The plain code: rendered as is without `html`, and always what Copy copies. */
	code: string
	/**
	 * Pre-highlighted markup (Shiki's output, a markdown renderer's code block)
	 * in place of the plain code. It is inserted as HTML: pass only markup the
	 * app produced. No highlighter is bundled. Give it a bare `<pre>` (a
	 * transparent theme): the block owns the tint and the padding.
	 */
	html?: string
	/** Language label in the header (`tsx`, `bash`). */
	language?: string
	/** Header text in place of the language: a file name, a command. */
	filename?: JSX.Element
	/** Number the lines. Plain code only: highlighted markup owns its lines. */
	lineNumbers?: boolean
	/** Wrap long lines instead of scrolling sideways. */
	wrap?: boolean
	/** Cap the body's height in pixels; taller code scrolls. */
	maxHeight?: number
	/** Hide the header; the copy button then floats over the top right corner. */
	hideHeader?: boolean
	/** Called after a successful copy. */
	onCopy?: () => void
	copyLabel?: string
	copiedLabel?: string
	copyFailedLabel?: string
	styles?: StyleArg
}

const look = (...styles: StyleArg[]) => toSolid(stylex.props(...styles))

/** Copy with the Clipboard API, falling back to a temporary textarea when it is unavailable or denied. */
async function copyText(text: string) {
	try {
		await navigator.clipboard.writeText(text)
		return true
	} catch {
		const textarea = document.createElement('textarea')
		textarea.value = text
		textarea.setAttribute('readonly', '')
		textarea.style.position = 'fixed'
		textarea.style.opacity = '0'
		// 16px: iOS Safari zooms into a focused field set smaller.
		textarea.style.fontSize = '16px'
		document.body.appendChild(textarea)
		textarea.select()
		textarea.setSelectionRange(0, textarea.value.length)
		let ok = false
		try {
			// oxlint-disable-next-line typescript/no-deprecated -- the only copy path where the Clipboard API is unavailable or denied
			ok = document.execCommand('copy')
		} catch {
			ok = false
		}
		textarea.remove()
		return ok
	}
}

function CopyButton(props: {
	code: string
	floating?: boolean
	label: string
	copiedLabel: string
	failedLabel: string
	onCopy?: () => void
}) {
	const [shown, setShown] = createSignal(false),
		[failed, setFailed] = createSignal(false)
	let timer = 0
	onCleanup(() => clearTimeout(timer))
	const copy = async () => {
		const ok = await copyText(props.code)
		setFailed(!ok)
		setShown(true)
		if (ok) props.onCopy?.()
		clearTimeout(timer)
		timer = window.setTimeout(() => setShown(false), 2000)
	}
	const outcome = () => (failed() ? props.failedLabel : props.copiedLabel)
	return (
		<>
			<Tooltip>
				<TooltipTrigger
					render={(trigger) => (
						<button
							{...trigger}
							{...look(s.copy, props.floating && s.floating)}
							type="button"
							// The name stays "Copy code": the result is announced from the live region.
							aria-label="Copy code"
							data-copied={shown() && !failed() ? 'true' : undefined}
							onClick={copy}
						>
							<span {...look(s.glyphCell)}>
								<span {...look(s.glyph, shown() && s.glyphHidden)}>
									<IconCopy size={14} stroke-width={1.5} />
								</span>
								<span
									{...look(
										s.glyph,
										!shown() && s.glyphHidden,
										failed() && s.glyphFailed,
									)}
								>
									<Show
										when={failed()}
										fallback={<IconCheck size={14} stroke-width={2} />}
									>
										<IconX size={14} stroke-width={2} />
									</Show>
								</span>
							</span>
						</button>
					)}
				/>
				<TooltipContent>{shown() ? outcome() : props.label}</TooltipContent>
			</Tooltip>
			{/* Beside the button, not inside it: a live region nested in a button can go unannounced. */}
			<span role="status" aria-live="polite" {...look(s.srOnly)}>
				{shown() ? outcome() : ''}
			</span>
		</>
	)
}

/**
 * Code or command output: a header with the language (or a file name) and a
 * copy button over a body that scrolls in a Glaze ScrollArea. It bundles no
 * highlighter; hand in highlighted markup as `html` and `code` stays the plain
 * string the button copies. Adapted from Fluid Functionalism's CodeBlock.
 */
export function CodeBlock(props: CodeBlockProps) {
	const rest = omit(
		props,
		'code',
		'html',
		'language',
		'filename',
		'lineNumbers',
		'wrap',
		'maxHeight',
		'hideHeader',
		'onCopy',
		'copyLabel',
		'copiedLabel',
		'copyFailedLabel',
		'styles',
		'class',
	)
	const lines = () => props.code.replace(/\n$/, '').split('\n'),
		heading = () => props.filename ?? props.language,
		copy = () => (
			<CopyButton
				code={props.code}
				floating={props.hideHeader}
				label={props.copyLabel ?? 'Copy'}
				copiedLabel={props.copiedLabel ?? 'Copied'}
				failedLabel={props.copyFailedLabel ?? 'Copy failed'}
				onCopy={props.onCopy}
			/>
		)
	return (
		<div
			data-slot="code-block"
			{...rest}
			{...look(s.root, props.styles)}
			class={[look(s.root, props.styles).class, props.class]}
		>
			<Show when={!props.hideHeader} fallback={copy()}>
				<div {...look(s.header)}>
					<span {...look(s.heading)}>{heading()}</span>
					{copy()}
				</div>
			</Show>
			<ScrollArea>
				<ScrollAreaViewport
					role="region"
					aria-label={props.language ? `Code, ${props.language}` : 'Code'}
					style={
						props.maxHeight
							? { 'max-height': `${props.maxHeight}px` }
							: undefined
					}
				>
					<ScrollAreaContent
						styles={[
							s.body,
							!props.hideHeader && s.bodyHeader,
							props.hideHeader && s.bodyFloating,
							props.wrap && s.bodyWrap,
						]}
					>
						<Show
							when={props.html === undefined}
							fallback={
								// oxlint-disable-next-line solid/no-innerhtml -- the app's own highlighter output, documented on `html`
								<div innerHTML={props.html} />
							}
						>
							<pre {...look(s.pre, props.wrap && s.preWrap)}>
								<code>
									<Show when={props.lineNumbers} fallback={props.code}>
										<For each={lines()}>
											{(line, index) => (
												<span {...look(s.lineRow)}>
													<span
														aria-hidden="true"
														{...look(
															s.lineNumber,
															s.lineNumberWidth(
																`${String(lines().length).length}ch`,
															),
														)}
													>
														{index() + 1}
													</span>
													<span {...look(s.lineText)}>{line || '\n'}</span>
												</span>
											)}
										</For>
									</Show>
								</code>
							</pre>
						</Show>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar orientation="vertical" />
				<ScrollAreaScrollbar orientation="horizontal" />
			</ScrollArea>
		</div>
	)
}
