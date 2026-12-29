import type { JSX } from '@solidjs/web'

import {
	IconCheck,
	IconChevronDown,
	IconCopy,
	IconFileCode,
	IconLoaderCircle,
} from '@celados/glaze/icons'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import * as stylex from '@stylexjs/stylex'
import { Button } from '@ui-sdk/solid/button'
import {
	Collapsible,
	CollapsiblePanel,
	CollapsibleTrigger,
} from '@ui-sdk/solid/collapsible'
import {
	createEffect,
	createSignal,
	createUniqueId,
	For,
	onCleanup,
	Show,
	untrack,
} from 'solid-js'

import {
	AgentCodeLine,
	useAgentCodeTokens,
	type AgentCodeLanguage,
} from './agent-code'
import { agentStyles as s } from './agents-styles'
import { disclosureTriggerMarker } from './disclosure-marker.stylex'

// Derived from beUI components/agents/file-diff.tsx; see docs/provenance.md.
export type FileDiffStatus = 'streaming' | 'complete'
export type FileDiffLineType = 'added' | 'removed' | 'context'
export type FileDiffLine = {
	id: string
	type?: FileDiffLineType
	oldLine?: number
	newLine?: number
	content: string
}
export type FileDiffProps = {
	/** The file's name in the header. */
	file: JSX.Element
	/** The lines streamed so far: `added`, `removed` or context (the default). */
	lines: FileDiffLine[]
	/** `streaming` (default) keeps the panel open and follows the newest line. */
	status?: FileDiffStatus
	open?: boolean
	/** Default `true`. */
	defaultOpen?: boolean
	onOpenChange?: (open: boolean) => void
	/** Close the panel when `status` turns `complete`. Default `true`. */
	collapseOnComplete?: boolean
	/** The lines' viewport height cap in pixels; more lines scroll. Default 220. */
	maxHeight?: number
	/** The highlighter's language. Default `typescript`. */
	language?: AgentCodeLanguage
	/** What the copy button copies. */
	copyText?: string
	/** Called on copy in place of the clipboard write. */
	onCopy?: () => void | Promise<void>
	class?: string
}

/**
 * A file edit an agent streams in: the file, its +/− counts and a status icon
 * on a UI SDK Collapsible trigger, the numbered, highlighted lines in a
 * ScrollArea that follows the newest line while streaming (`stickToEnd`), and
 * a copy button. It opens while streaming and closes when complete.
 */
export function FileDiff(props: FileDiffProps) {
	const id = createUniqueId()
	const [internalOpen, setInternalOpen] = createSignal(
		untrack(() => props.defaultOpen ?? true),
	)
	const open = () => props.open ?? internalOpen()
	const streaming = () => (props.status ?? 'streaming') === 'streaming'
	let previousStreaming = untrack(streaming)
	const [copied, setCopied] = createSignal(false)
	let timer: number | undefined
	let disposed = false
	onCleanup(() => {
		disposed = true
		clearTimeout(timer)
	})
	const setOpen = (next: boolean) => {
		if (props.open === undefined) setInternalOpen(next)
		props.onOpenChange?.(next)
	}
	createEffect(
		() => ({
			active: streaming(),
			collapse: props.collapseOnComplete ?? true,
			controlled: props.open !== undefined,
			notify: props.onOpenChange,
		}),
		(current) => {
			const next = current.active ? true : current.collapse ? false : undefined
			if (current.active !== previousStreaming && next !== undefined) {
				if (!current.controlled) setInternalOpen(next)
				current.notify?.(next)
			}
			previousStreaming = current.active
		},
	)
	const tokens = useAgentCodeTokens(
		() => props.lines.map((line) => line.content).join('\n'),
		() => props.language ?? 'typescript',
	)
	const copy = async () => {
		try {
			if (props.onCopy) await props.onCopy()
			else if (navigator.clipboard && props.copyText !== undefined)
				await navigator.clipboard.writeText(props.copyText)
			else return
			if (disposed) return
			setCopied(true)
			clearTimeout(timer)
			timer = window.setTimeout(() => setCopied(false), 1600)
		} catch {
			/* A failed clipboard operation must not report success. */
		}
	}
	const additions = () =>
		props.lines.filter((line) => line.type === 'added').length
	const deletions = () =>
		props.lines.filter((line) => line.type === 'removed').length
	return (
		<Collapsible
			open={open()}
			onOpenChange={setOpen}
			data-status={props.status ?? 'streaming'}
			aria-busy={streaming() ? 'true' : 'false'}
			class={[stylex.props(s.diffRoot).class, props.class]}
		>
			<CollapsibleTrigger
				id={`${id}-trigger`}
				{...stylex.props(disclosureTriggerMarker, s.diffTrigger)}
			>
				<IconFileCode aria-hidden="true" size={16} />
				<span {...stylex.props(s.diffFilename)}>{props.file}</span>
				<Show when={additions()}>
					<span {...stylex.props(s.diffCount, s.diffAddedText)}>
						+{additions()}
					</span>
				</Show>
				<Show when={deletions()}>
					<span {...stylex.props(s.diffCount, s.diffRemovedText)}>
						−{deletions()}
					</span>
				</Show>
				<Show
					when={streaming()}
					fallback={<IconCheck aria-label="Changes applied" size={14} />}
				>
					<IconLoaderCircle
						aria-label="Applying changes"
						size={14}
						{...stylex.props(s.codeSpinner)}
					/>
				</Show>
				<IconChevronDown
					aria-hidden="true"
					size={14}
					{...stylex.props(s.diffChevron)}
				/>
			</CollapsibleTrigger>
			<CollapsiblePanel
				keepMounted
				role="region"
				aria-labelledby={`${id}-trigger`}
				{...stylex.props(s.disclosurePanel)}
			>
				<div {...stylex.props(s.diffIndent)}>
					<div {...stylex.props(s.diffPanel)}>
						<ScrollArea stickToEnd={streaming()}>
							<ScrollAreaViewport
								data-slot="file-diff-viewport"
								aria-label="File changes"
								aria-live="polite"
								styles={[
									s.diffViewport,
									s.cappedHeight(`${props.maxHeight ?? 220}px`),
								]}
							>
								<ScrollAreaContent>
									<For each={props.lines}>
										{(line, index) => (
											<div
												data-change={line.type ?? 'context'}
												{...stylex.props(
													s.diffLine,
													line.type === 'added' && s.diffAdded,
													line.type === 'removed' && s.diffRemoved,
												)}
											>
												<span {...stylex.props(s.diffNumber)}>
													{line.oldLine}
												</span>
												<span {...stylex.props(s.diffNumber)}>
													{line.newLine}
												</span>
												<span
													{...stylex.props(
														s.diffSign,
														line.type === 'added' && s.diffAddedText,
														line.type === 'removed' && s.diffRemovedText,
													)}
												>
													{line.type === 'added'
														? '+'
														: line.type === 'removed'
															? '−'
															: ''}
												</span>
												<AgentCodeLine
													code={line.content}
													tokens={tokens()?.[index()]}
													class={stylex.props(s.diffContent).class}
												/>
											</div>
										)}
									</For>
								</ScrollAreaContent>
							</ScrollAreaViewport>
							<ScrollAreaScrollbar orientation="vertical" />
							<ScrollAreaScrollbar orientation="horizontal" />
						</ScrollArea>
						<Show when={props.copyText || props.onCopy}>
							<div {...stylex.props(s.diffFooter)}>
								<Button
									aria-label={copied() ? 'Copied' : 'Copy diff'}
									onClick={copy}
									{...stylex.props(s.codeCopy)}
								>
									<Show when={copied()} fallback={<IconCopy size={14} />}>
										<IconCheck size={14} />
									</Show>
								</Button>
							</div>
						</Show>
					</div>
				</div>
			</CollapsiblePanel>
		</Collapsible>
	)
}
